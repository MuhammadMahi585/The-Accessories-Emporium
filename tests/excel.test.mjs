import assert from "node:assert/strict";
import test from "node:test";
import { readSheet } from "read-excel-file/universal-single-thread";
import write from "write-excel-file/universal-single-thread";
import { rankPhotos, sameModel } from "@/app/lib/photoMatch";
import { amount, blankSheet, guessCategory, listSheet, readSheetRows } from "@/app/lib/productSheet";

const shop = [
  { _id: "a".repeat(24), name: "Logitech M185 Mouse", category: "Mouse", price: 2940, stock: 1 },
  { _id: "b".repeat(24), name: "Bloody G575 Headset", category: "Headsets | Headphones | Mic", price: 6800, stock: 5 },
  { _id: "c".repeat(24), name: "Bloody G575 Headset", category: "Headsets | Headphones | Mic", price: 7000, stock: 4 },
];
const file = async ({ data, options }) => readSheet(await write(data, options).toBlob());

test("the downloaded list can be uploaded again and nothing changes", async () => {
  const rows = await file(listSheet(shop));
  assert.deepEqual(rows[0], ["Product name", "Category", "Price (Rs.)", "Quantity", "Product ID"]);
  const read = readSheetRows(rows, shop);
  assert.deepEqual([read.added.length, read.changed.length, read.same, read.problems.length], [0, 0, 3, 0]);
  rows[1][2] = 9000;
  assert.equal(readSheetRows(rows, shop).changed[0].change.price, 9000);
});
test("the empty sheet has headings the site understands", async () => {
  const [head] = await file(blankSheet());
  const read = readSheetRows([head, ["TP-Link Archer C6 Router", 9500, 3, null, null, null]], shop);
  assert.deepEqual([read.added[0].name, read.added[0].price, read.added[0].stock, read.added[0].category], ["TP-Link Archer C6 Router", 9500, 3, "Network Products"]);
});
test("a shop's own sheet is read, whatever its headings are called", () => {
  const read = readSheetRows([["My price list", null, null], ["Item", "Qty", "Rate"], ["logitech m185  mouse", "4 pcs", "Rs. 3,000/-"], ["Bloody S98", 2, 12270], [null, null, null]], shop);
  assert.deepEqual(read.changed[0].change, { price: 3000, stock: 4 });
  assert.equal(read.added[0].category, "Keyboard");
  assert.ok(read.added[0].photos.length > 0 && read.added[0].features.length > 0);
});
test("rows that are not clear are left out with a reason", () => {
  const read = readSheetRows([["Product", "Price", "Quantity"], ["Bloody G575 Headset", 1, 1], ["New A", "abc", 1], ["New B", 100, 1.5], ["New C", 100, null], ["New D", -5, 1], ["New E", 0, 1], ["New F", 10, 1], ["new f", 10, 1], [null, 5, 5]], shop);
  assert.deepEqual(read.problems.map((item) => item.line), [2, 3, 4, 5, 6, 7, 9, 10]);
  assert.equal(read.added.length, 1);
  assert.throws(() => readSheetRows([["hello"], ["there"]], shop), /headings/);
  assert.throws(() => readSheetRows([["Product", "Price"], ...Array.from({ length: 501 }, (_, i) => [`P${i}`, 5])], shop), /500/);
});
test("money and quantities are read as people write them", () => {
  for (const [value, wanted] of [["Rs. 5,500", 5500], ["PKR 1200/-", 1200], [" 12 ", 12], [7, 7], ["", null], [null, null]]) assert.equal(amount(value), wanted);
  for (const bad of ["5.5k", "ten", "-4", "1 2"]) assert.ok(Number.isNaN(amount(bad)), bad);
});
test("a category is guessed from the name", () => {
  for (const [name, wanted] of [["Kingston DTX 128GB USB", "USB Flash Drives"], ["Redragon K552 Keyboard", "Keyboard"], ["XL Mouse Pad", "Peripherals / Misc"], ["Something", "Other"]]) assert.equal(guessCategory(name, []), wanted);
});
test("only a photo of the same model is picked by itself", () => {
  const photo = (title, url = "https://x.com/a.jpg", site = "x.com") => ({ title, url, site, width: 800, height: 800 });
  assert.ok(sameModel("Logitech G213 Prodigy RGB Gaming Keyboard", photo("Logitech G213 Prodigy")));
  assert.ok(!sameModel("Logitech G213 Prodigy RGB Gaming Keyboard", photo("Logitech G413 Keyboard")));
  assert.ok(sameModel("A4Tech FG10 Wireless Mouse", photo("A4Tech Fstyler FG-10")));
  assert.ok(!sameModel("Hyper X Cloud 2 Wired", photo("HyperX Cloud 3 Wired")));
  assert.ok(sameModel("Bloody G565 7.1 USB Headset", photo("Bloody G565 headset")));
  assert.ok(!sameModel("Kingston DTX 128GB", photo("Kingston DTX 64GB")));
  assert.ok(!sameModel("Logitech G213", photo("Bloody G213 thing")) );
  const ranked = rankPhotos("Logitech M185", [photo("Mouse"), photo("Logitech M185"), photo("Logitech M185", "https://resource.logitech.com/m185.png", "logitech.com")]);
  assert.deepEqual(ranked.map((item) => item.site + item.match), ["logitech.comtrue", "x.comtrue", "x.comfalse"]);
});
