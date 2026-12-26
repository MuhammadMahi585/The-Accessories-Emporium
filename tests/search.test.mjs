import assert from "node:assert/strict";
import test from "node:test";
import { complete, countable, ideas, readQuery, searchProducts, suggestions } from "@/app/lib/search";

const HEAD = "Headsets | Headphones | Mic";
const make = (name, category, salePrice, values = {}) => ({ _id: name, name, category, salePrice, stock: 5, ...values });
const goods = [
  make("Hyper X Cloud 2 Wired", HEAD, 11000), make("HyperX Cloud 3 Wireless", HEAD, 21500), make("Bloody G535 Headset", HEAD, 6800), make("Bloody G575 Headset", HEAD, 5000), make("Logitech Pro X Headset", HEAD, 33000),
  make("Bloody S98 RGB Gaming Keyboard", "Keyboard", 12270, { description: "Gives your mouse more room." }), make("Bloody B930 Tenkeyless Keyboard", "Keyboard", 12010), make("Logitech K120 Keyboard", "Keyboard", 2300, { features: ["Protection: Spill-resistant"] }),
  make("Bloody A60 Gaming Mouse", "Mouse", 5220), make("Bloody W70 Gaming Mouse", "Mouse", 5480), make("Logitech G102 Mouse", "Mouse", 5200), make("Kingstone DTX 128GB", "USB Flash Drives", 2400),
];
const names = (query) => searchProducts(query, goods).items.map((item) => item.name);

test("names come first, then details", () => {
  assert.deepEqual(names("bloody mouse"), ["Bloody A60 Gaming Mouse", "Bloody W70 Gaming Mouse"]);
  assert.deepEqual(names("spill"), ["Logitech K120 Keyboard"]);
  assert.equal(names("keyboards").length, 3);
  assert.equal(names("hyperx").length, 2);
  assert.equal(names("hyper x cloud 3").length, 1);
  assert.deepEqual(names("kingston"), ["Kingstone DTX 128GB"]);
});
test("spelling mistakes still find the products and say what was used", () => {
  for (const [wrong, right] of [["keybord", "keyboard"], ["keyborad", "keyboard"], ["logitach", "logitech"], ["blody mouse", "bloody mouse"], ["hedset", "headset"]]) {
    const { items, fixed } = searchProducts(wrong, goods);
    assert.ok(items.length, wrong);
    assert.equal(fixed.replace("headsets", "headset"), right);
  }
  assert.equal(searchProducts("keyboard", goods).fixed, "");
  assert.equal(searchProducts("pen drive", goods).fixed, "flash drive");
  assert.equal(searchProducts("handsfree", goods).items.length, 5);
  assert.equal(searchProducts("spill", goods).mentioned, true);
});
test("model numbers are never changed into another product", () => {
  assert.deepEqual(names("g545"), []);
  assert.deepEqual(names("logitech g103"), []);
});
test("nonsense and symbols find nothing and never fail", () => {
  for (const query of ["zzzzqqq", "laptop", "!!!", "(((", "\\", " ", "🎧"]) {
    assert.deepEqual(names(query), [], query);
    assert.equal(typeof complete(query, goods), "string");
    assert.deepEqual(suggestions(query, goods), []);
  }
  assert.deepEqual(searchProducts("key", []).items, []);
});
test("a highest price in the words is understood", () => {
  assert.deepEqual(readQuery("Headsets under Rs. 6,000"), { words: ["headsets"], max: 6000 });
  assert.equal(readQuery("mouse under 5k").max, 5000);
  assert.deepEqual(names("Headsets under Rs. 6,000"), ["Bloody G575 Headset"]);
});
test("the word being typed is finished", () => {
  assert.equal(complete("key", goods), "board");
  assert.equal(complete("Log", goods), "itech");
  assert.equal(complete("bloody m", goods), "ouse");
  assert.equal(complete("keyboard", goods), "");
  assert.equal(complete("k", goods), "");
  assert.ok(["headset", "keyboard", "mouse"].includes(complete("bloody ", goods)));
});
test("every suggestion finds something in stock", () => {
  const list = ideas(goods);
  assert.ok(list.includes("Bloody mouse"));
  assert.ok(list.some((idea) => /under Rs\./.test(idea)));
  for (const idea of list) assert.ok(names(idea).length, idea);
  assert.equal(suggestions("key", goods)[0], "keyboard");
});
test("only the shop's own words are counted as a popular search", () => {
  assert.equal(countable("KEYBORD", goods), "keyboard");
  assert.equal(countable("bloo mou", goods), "bloody mouse");
  for (const text of ["my name is ali", "03001234567", "stupid shop", "bloody stupid", "x"]) assert.equal(countable(text, goods), "", text);
});

test("a budget is understood in English, Roman Urdu and Urdu", () => {
  const cases = { "headset under Rs. 6,000": 6000, "mujhe 6000 tak headset chahiye": 6000, "mouse 2500 se kam": 2500, "6 hazar tak keyboard": 6000, "mera budget 5k hai": 5000, "ماؤس 3000 تک": 3000, "rs 4000 ke andar": 4000, "128gb usb": null, "7.1 sound": null, "G565 headset": null };
  for (const [query, max] of Object.entries(cases)) assert.equal(readQuery(query).max, max, query);
});
