import assert from "node:assert/strict";
import test from "node:test";
import { isLive, priceProduct, quoteCart } from "@/app/lib/pricing";

const now = Date.parse("2026-01-10T12:00:00Z");
const mouse = { _id: "m", name: "Mouse", category: "Mouse", price: 1000 };
const drive = { _id: "d", name: "Drive", category: "USB", price: 2500, discountPercent: 20 };
const sale = (values) => ({ title: "Sale", kind: "percent", value: 10, scope: "all", active: true, ...values });

test("a product without a discount keeps its price", () => {
  assert.deepEqual(priceProduct(mouse, [], now), { listPrice: 1000, salePrice: 1000, offPercent: 0, offerTitle: "", offerEndsAt: null });
});
test("the biggest discount wins and discounts never add up", () => {
  assert.equal(priceProduct(drive, [sale({ value: 10 })], now).salePrice, 2000);
  assert.equal(priceProduct(drive, [sale({ value: 30 }), sale({ value: 25 })], now).salePrice, 1750);
});
test("no discount can go over 90 percent", () => {
  assert.equal(priceProduct({ ...mouse, discountPercent: 100 }, [], now).salePrice, 100);
});
test("a discount that has ended no longer counts", () => {
  assert.equal(priceProduct({ ...drive, discountEndsAt: "2026-01-10T11:59:59Z" }, [], now).salePrice, 2500);
});
test("an offer runs from its start up to its end, not beyond", () => {
  const offer = sale({ startsAt: "2026-01-10T12:00:00Z", endsAt: "2026-01-11T12:00:00Z" });
  assert.equal(isLive(offer, now - 1), false);
  assert.equal(isLive(offer, now), true);
  assert.equal(isLive(offer, Date.parse(offer.endsAt)), false);
  assert.equal(isLive({ ...offer, active: false }, now), false);
});
test("a category or product offer only changes what it covers", () => {
  const usb = sale({ scope: "category", category: "USB", value: 50 });
  assert.equal(priceProduct(mouse, [usb], now).offPercent, 0);
  assert.equal(priceProduct(drive, [usb], now).offPercent, 50);
  assert.equal(priceProduct(mouse, [sale({ scope: "products", products: ["m"] })], now).offPercent, 10);
});
test("a code only discounts items that are not on sale already", () => {
  const quote = quoteCart([{ product: mouse, quantity: 2 }, { product: drive, quantity: 1 }], [sale({ code: "SAVE10" })], " save10 ", now);
  assert.equal(quote.subtotal, 4000);
  assert.equal(quote.coupon.discount, 200);
  assert.equal(quote.total, 3800);
});
test("wrong, ended or too small orders explain why the code fails", () => {
  const items = [{ product: mouse, quantity: 1 }];
  assert.match(quoteCart(items, [], "NOPE", now).couponError, /not valid/);
  assert.match(quoteCart(items, [sale({ code: "OLD", endsAt: "2026-01-01" })], "OLD", now).couponError, /expired/);
  assert.match(quoteCart(items, [sale({ code: "BIG", minOrder: 5000 })], "BIG", now).couponError, /Spend Rs\. 5,000/);
  assert.match(quoteCart([{ product: drive, quantity: 1 }], [sale({ code: "ANY" })], "ANY", now).couponError, /already on sale/);
});
test("a rupee code can never make the order free or negative", () => {
  const quote = quoteCart([{ product: mouse, quantity: 1 }], [sale({ code: "GIFT", kind: "amount", value: 9999 })], "GIFT", now);
  assert.equal(quote.total, 1);
});
test("odd quantities and removed products can't break a cart", () => {
  const quote = quoteCart([{ product: null, quantity: 3 }, { product: mouse, quantity: -4 }, { product: mouse, quantity: "2.9" }], [], "", now);
  assert.deepEqual(quote.lines.map((line) => line.quantity), [1, 2]);
  assert.equal(quoteCart([], [], "", now).total, 0);
});
