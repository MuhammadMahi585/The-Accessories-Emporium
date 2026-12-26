import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import Orders from "@/app/models/orders";
import Payment from "@/app/models/payment";
import Product from "@/app/models/products";
import User from "@/app/models/user";
import { PUT as approve } from "@/app/api/payments/approve/route";

// A tiny stand-in for the database that can be told to fail.
const ID = "b".repeat(24);
let payment, stock, orders, broken;
console.error = () => {};

beforeEach(() => {
  payment = { _id: ID, user: "u", reviewStatus: "pending", couponDiscount: 0, method: "Bank", paymentRef: "T1", cartSnapshot: [{ product: "one", name: "One", priceAtPurchase: 100, quantity: 2 }, { product: "two", name: "Two", priceAtPurchase: 50, quantity: 1 }] };
  stock = { one: 5, two: 5 };
  orders = [];
  broken = {};
  Payment.findOneAndUpdate = async (query, { $set }) => (payment.reviewStatus === "pending" ? Object.assign(payment, $set) : null);
  Payment.findByIdAndUpdate = async (id, { $set }) => Object.assign(payment, $set);
  Payment.exists = async ({ method }) => !method || payment.method === method;
  Product.findOneAndUpdate = async ({ _id, stock: need }, { $inc }) => {
    if (broken.product === _id) throw new Error("connection lost");
    if (stock[_id] < need.$gte) return null;
    stock[_id] += $inc.stock;
    return {};
  };
  Product.findByIdAndUpdate = async (id, { $inc }) => {
    if (broken.undo-- > 0) throw new Error("connection lost");
    stock[id] += $inc.stock;
  };
  Orders.create = async (order) => {
    if (broken.order) throw new Error("connection lost");
    orders.push(order);
    return { _id: "o", ...order };
  };
  User.findByIdAndUpdate = async () => {};
});
const send = (more = {}) => approve(new Request("http://shop.test", { method: "PUT", body: JSON.stringify({ paymentId: ID, ...more }) }));

test("approving makes one order and lowers the stock", async () => {
  assert.equal((await send()).status, 200);
  assert.equal(orders[0].totalAmount, 250);
  assert.deepEqual(stock, { one: 3, two: 4 });
});
test("a double click makes only one order", async () => {
  const replies = await Promise.all([send(), send()]);
  assert.deepEqual(replies.map((reply) => reply.status).sort(), [200, 400]);
  assert.equal(orders.length, 1);
});
test("a connection lost while lowering stock leaves everything as it was", async () => {
  broken = { product: "two", undo: 2 };
  assert.equal((await send()).status, 500);
  assert.equal(payment.reviewStatus, "pending");
  assert.deepEqual(stock, { one: 5, two: 5 });
  broken = {};
  assert.equal((await send()).status, 200, "it can be approved again");
});
test("a connection lost while saving the order leaves everything as it was", async () => {
  broken = { order: true };
  assert.equal((await send()).status, 500);
  assert.equal(payment.reviewStatus, "pending");
  assert.deepEqual(stock, { one: 5, two: 5 });
});
test("too little stock puts back what was taken and says so", async () => {
  stock.two = 0;
  const reply = await send();
  assert.equal(reply.status, 400);
  assert.match((await reply.json()).message, /contact them about a refund/);
  assert.deepEqual(stock, { one: 5, two: 0 });
  assert.equal(orders.length, 0);
});
test("cash on delivery needs a delivery charge, and stays unpaid until it is delivered", async () => {
  payment.method = "COD";
  assert.equal((await send()).status, 400);
  assert.equal((await send({ deliveryCharge: -5 })).status, 400);
  assert.equal((await send({ deliveryCharge: { $gt: 0 } })).status, 400);
  assert.deepEqual([payment.reviewStatus, orders.length, stock.one], ["pending", 0, 5], "nothing happens until the charge is right");
  assert.equal((await send({ deliveryCharge: "250" })).status, 200);
  const [order] = orders;
  assert.deepEqual([order.paymentStatus, order.deliveryCharge, order.totalAmount], ["pending", 250, 250], "the charge is kept apart from the total");
});
