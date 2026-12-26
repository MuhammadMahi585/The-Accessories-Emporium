import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { deviceOf, isRobot, readerOf, READERS, sourceOf } from "@/app/lib/sources";
import { duration, summarise } from "@/app/lib/traffic";

test("each visit is credited to the right place", () => {
  const cases = [
    [{ referrer: "https://www.google.com/" }, "search", "Google"],
    [{ referrer: "https://www.google.com.pk/search?q=ssd" }, "search", "Google"],
    [{ referrer: "android-app://com.google.android.googlequicksearchbox/" }, "search", "Google"],
    [{ referrer: "https://gemini.google.com/app" }, "ai", "Gemini"],
    [{ referrer: "https://chatgpt.com/" }, "ai", "ChatGPT"],
    [{ search: "?utm_source=chatgpt.com" }, "ai", "ChatGPT"],
    [{ referrer: "https://www.perplexity.ai/search" }, "ai", "Perplexity"],
    [{ referrer: "https://l.instagram.com/" }, "social", "Instagram"],
    [{ referrer: "https://t.co/x" }, "social", "X"],
    [{ referrer: "https://www.google.com/", search: "?gclid=1" }, "ad", "Google Ads"],
    [{ referrer: "https://www.google.com/", search: "?gad_source=1&gbraid=x" }, "ad", "Google Ads"],
    [{ referrer: "https://www.google.com/", search: "?wbraid=x" }, "ad", "Google Ads"],
    [{ referrer: "https://blog.example.org/a" }, "site", "blog.example.org"],
    [{ referrer: "https://shop.test/x", own: "shop.test" }, "direct", "Typed in or unknown"],
    [{ referrer: "https://notgoogle.com/" }, "site", "notgoogle.com"],
    [{ referrer: "not a link" }, "direct", "Typed in or unknown"],
    [{}, "direct", "Typed in or unknown"],
  ];
  for (const [from, channel, source] of cases) assert.deepEqual(sourceOf(from), { channel, source }, JSON.stringify(from));
});
test("readers and devices are recognised", () => {
  assert.equal(readerOf("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")[2], "Google");
  assert.equal(readerOf("Mozilla/5.0 (Windows NT 10.0) Chrome/140"), null);
  assert.equal(isRobot(""), true);
  assert.equal(isRobot("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1"), false);
  assert.equal(deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)"), "Phone");
  assert.equal(deviceOf("Mozilla/5.0 (Linux; Android 15; SM-X910) Chrome/140 Safari"), "Tablet");
  assert.equal(deviceOf("Mozilla/5.0 (Windows NT 10.0)"), "Computer");
});
test("the server's gate knows every reader on the list", () => {
  const gate = readFileSync(new URL("../src/proxy.js", import.meta.url), "utf8").match(/value: "\.\*\((.*?)\)\.\*"/)[1].split("|");
  assert.deepEqual(gate.sort(), READERS.map(([name]) => name).sort());
});

const now = new Date("2026-06-15T12:00:00Z");
const visit = (visitor, at, values = {}) => ({ visitor, startedAt: at, lastAt: at, seconds: 60, pages: [{ path: "/", seconds: 60 }], channel: "direct", source: "Typed in or unknown", device: "Phone", isNewVisitor: true, ...values });

test("visitors, accounts and orders add up", () => {
  const first = visit("a", "2026-06-14T10:00:00Z", { channel: "search", source: "Google", user: "u1" });
  const second = visit("a", "2026-06-15T11:58:00Z", { user: "u1", isNewVisitor: false, pages: [{ path: "/", seconds: 20 }, { path: "/shop", seconds: 40 }] });
  const old = visit("b", "2026-06-05T10:00:00Z");
  const data = summarise({
    visits: [first, second, old], accountVisits: [second, first], range: "7d", since: "2026-05-01", now,
    users: [{ _id: "u1", name: "Ali", createdAt: "2026-06-14T10:05:00Z" }, { _id: "u2", name: "Sana", createdAt: "2025-01-01" }],
    orders: [{ user: "u1", totalAmount: 900, status: "processing", createdAt: "2026-06-15T11:59:00Z" }, { user: "u1", totalAmount: 5, status: "cancelled", createdAt: "2026-06-15T11:59:00Z" }],
    reads: [{ day: "2026-06-15", reader: "GPTBot", count: 3, lastAt: now }, { day: "2026-01-01", reader: "Googlebot", count: 9, lastAt: now }],
  });
  assert.deepEqual([data.current.visitors, data.current.visits, data.current.seconds, data.current.pages, data.current.accounts], [1, 2, 60, 1.5, 1]);
  assert.equal(data.previous.visits, 1);
  assert.equal(data.live, 1);
  assert.deepEqual(data.search, { now: 1, before: 0 });
  const google = data.sources.find((row) => row.name === "Google");
  assert.deepEqual([google.accounts, google.orders, google.sales], [1, 1, 900], "the order goes to Google, not to the later typed-in visit");
  assert.deepEqual(data.accounts.map((user) => [user.name, user.visits, user.seconds, user.orders, user.source]), [["Ali", 2, 120, 1, "Google"], ["Sana", 0, 0, 0, ""]]);
  assert.deepEqual(data.readers.map((row) => [row.name, row.count]), [["GPTBot", 3]]);
  assert.equal(data.trend.length, 7);
  assert.equal(data.trend.reduce((total, day) => total + day.visits, 0), 2);
  assert.equal(data.pages[0].path, "/");
});
test("days follow Pakistan time", () => {
  const data = summarise({ visits: [visit("a", "2026-06-14T20:00:00Z")], range: "7d", now });
  assert.equal(data.trend.at(-1).visits, 1, "1 in the morning on the 15th in Pakistan");
});
test("a new shop shows zeros and compares nothing", () => {
  for (const range of ["7d", "12m", "all", "odd"]) {
    const data = summarise({ range, now });
    assert.equal(data.current.visits, 0);
    assert.equal(data.search.before, null);
    assert.ok(data.trend.length > 0);
  }
  assert.deepEqual([duration(0), duration(59.6), duration(125), duration(7260)], ["0 s", "1 min", "2 min 5 s", "2 h 1 min"]);
});
