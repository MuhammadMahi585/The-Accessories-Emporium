import assert from "node:assert/strict";
import test from "node:test";
import { brandOf, menuView } from "@/app/lib/menu";

const goods = [
  { _id: 1, name: "Kingstone DTX 128GB", category: "USB", stock: 0, offPercent: 0 }, { _id: 2, name: "Kingston DTX 64GB", category: "USB", stock: 5, offPercent: 0 },
  { _id: 3, name: "Hyper X Cloud 2", category: "Headsets", stock: 5, offPercent: 0 }, { _id: 4, name: "HyperX Cloud 3", category: "Headsets", stock: 5, offPercent: 15 }, { _id: 5, name: "No name", category: "Headsets", stock: 5, offPercent: 0 },
];
test("a brand is found however its name is typed", () => {
  assert.deepEqual(goods.map((item) => brandOf(item.name)), ["Kingston", "Kingston", "HyperX", "HyperX", ""]);
  assert.equal(brandOf("Graphpad"), "", "a brand inside another word does not count");
});
test("the menu starts with the whole shop, then the biggest category", () => {
  const menu = menuView(goods);
  assert.deepEqual(menu.map((group) => [group.name, group.count]), [["", 5], ["Headsets", 3], ["USB", 2]]);
  assert.deepEqual(menu[1].brands, [{ name: "HyperX", count: 2 }]);
  assert.equal(menu[1].products[0]._id, 4, "the deal is first");
  assert.equal(menu[2].products.at(-1)._id, 1, "sold out is last");
});
test("an empty shop has no menu entries", () => assert.deepEqual([menuView([]), menuView(null)], [[], []]));
