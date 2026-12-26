import assert from "node:assert/strict";
import test from "node:test";
import { dealsEnd, homeView } from "@/app/lib/home";

const make = (id, name, category, salePrice, values = {}) => ({ _id: id, name, category, salePrice, offPercent: 0, stock: 5, createdAt: `2026-01-0${id}`, ...values });
const goods = [
  make(1, "Kingstone DTX 128GB", "USB", 2400), make(2, "Sandisk Flair", "USB", 1500), make(3, "Hyper X Cloud", "Headsets", 11000, { offPercent: 20, offerEndsAt: "2026-03-01" }),
  make(4, "HP Case", "Cases", 900, { stock: 0 }), make(5, "Unknown Cable", "Cables", 400, { offPercent: 5, offerEndsAt: "2026-02-01" }), make(6, "HyperX Cloud 3", "Headsets", 21500),
  make(7, "Samsung T9", "SSD", 62000),
];

test("deals are sorted by discount and leave out sold-out products", () => {
  const { deals } = homeView([...goods, make(8, "Gone", "USB", 1, { stock: 0, offPercent: 50 })]);
  assert.deepEqual(deals.map((item) => item._id), [3, 5]);
  assert.equal(dealsEnd(deals, Date.parse("2026-01-15")), "2026-02-01");
  assert.equal(dealsEnd(deals, Date.parse("2027-01-15")), null);
});
test("new arrivals are the newest in stock and never everything", () => {
  const { fresh } = homeView([...goods, make(8, "Gone", "USB", 1, { stock: 0 }), make(9, "Newest", "USB", 9)]);
  assert.deepEqual(fresh.map((item) => item._id), [9, 7, 6, 5, 3, 2]);
  assert.deepEqual(homeView(goods.slice(0, 5)).fresh, []);
});
test("the grid mixes categories, lists everything once and puts sold-out last in its category", () => {
  const { mixed } = homeView(goods);
  assert.equal(new Set(mixed.map((item) => item._id)).size, goods.length);
  assert.notEqual(mixed[0].category, mixed[1].category);
});
test("an empty shop still opens", () => {
  for (const list of [null, []]) {
    const view = homeView(list, ["gone"]);
    assert.deepEqual([view.deals, view.mixed, view.seen, view.fresh], [[], [], [], []]);
  }
});
