import assert from "node:assert/strict";
import test from "node:test";

process.env.NEXT_PUBLIC_GOOGLE_ADS_TAG = " AW-123456789/AbC-d_f ";
const { readTag, reportOrder } = await import("@/app/lib/googleAds");

test("only a full Google Ads tag is accepted", () => {
  assert.equal(readTag("AW-123/abc")[1], "AW-123");
  for (const wrong of ["", undefined, "AW-123", "G-123/abc", "AW-12x/abc", "AW-123/a b"]) assert.equal(readTag(wrong), null);
});

test("an order is reported with its amount and number, and the script loads once", () => {
  const scripts = [];
  globalThis.window = {};
  globalThis.document = { createElement: () => ({}), head: { appendChild: (item) => scripts.push(item.src) } };
  reportOrder("one", 2881);
  reportOrder("two", 500);
  const sent = window.dataLayer.map((item) => [...item]).filter(([kind]) => kind === "event");
  assert.deepEqual(sent[0], ["event", "conversion", { send_to: "AW-123456789/AbC-d_f", value: 2881, currency: "PKR", transaction_id: "one" }]);
  assert.equal(sent.length, 2);
  assert.deepEqual(scripts, ["https://www.googletagmanager.com/gtag/js?id=AW-123456789"]);
});
