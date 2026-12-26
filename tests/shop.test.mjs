import assert from "node:assert/strict";
import test from "node:test";
import { analyse, change, ordersCsv, ticks } from "@/app/lib/analytics";
import { answer } from "@/app/lib/answers";
import { byRating, modelFor, productHref, rupees, shopHref, shortCategory, thumb } from "@/app/lib/format";
import { HELP } from "@/app/lib/help";
import { nextPage } from "@/app/lib/nextPage";
import { readProduct } from "@/app/lib/productInput";
import { alreadySold, READY_PRODUCTS, suggestedPrice } from "@/app/lib/readyProducts";

const goods = [
  { _id: "1", name: "Sandisk Ultra 64GB", category: "USB Flash Drives", stock: 0, salePrice: 1500, offPercent: 0 },
  { _id: "2", name: "Sandisk Extreme 1TB", category: "Solid-State Drives (SSD)", stock: 2, salePrice: 30000, offPercent: 0 },
  { _id: "3", name: "Logitech G535", category: "Headsets | Headphones | Mic", stock: 4, salePrice: 20000, offPercent: 5 },
  { _id: "4", name: "HP Thailand Case", category: "Phone Cases", stock: 9, salePrice: 900, offPercent: 0 },
];
const help = (question) => HELP.findIndex(([, text]) => text === answer(question, goods).text);

test("the chat answers everyday questions from the help page", () => {
  assert.equal(help("when and where can I collect it"), 0);
  assert.equal(help("how can i order from you"), 1);
  assert.equal(help("how can I pay"), 2);
  assert.equal(help("how can i track my order"), 3);
  assert.equal(help("where is my order?"), 3);
  assert.equal(help("do you have any discount codes"), 4);
  assert.equal(help("my payment was rejected"), 5);
});
test("the chat finds products and says when it doesn't know", () => {
  const names = (question) => answer(question, goods).products?.map((item) => item._id);
  assert.deepEqual(names("Do you have headsets?"), ["3"]);
  assert.deepEqual(names("sandisk"), ["2", "1"]);
  assert.deepEqual(names("hp"), ["4"]);
  assert.match(answer("What do you sell?", goods).text, /Headsets/);
  assert.match(answer("how much is delivery", goods).text, /charges are separate/);
  assert.match(answer("who won the match", goods).text, /don't know/);
  assert.match(answer("sandisk", []).text, /don't know/);
});
test("names, links and prices", () => {
  assert.equal(rupees("1234.6"), "Rs. 1,235");
  assert.equal(rupees(undefined), "Rs. 0");
  assert.equal(productHref({ _id: "9", name: "Café & Mouse / 2" }), "/product/cafe-mouse-2-9");
  assert.equal(productHref({ _id: "9", name: "ماؤس" }), "/product/9");
  assert.equal(shopHref({ category: "A & B" }), "/shop?category=A+%26+B");
  assert.equal(shortCategory("Headsets | Mic"), "Headsets");
  assert.equal(modelFor("Mouse pads"), "mouse" === modelFor("Mouse") ? modelFor("Mouse pads") : null);
  assert.equal(modelFor("Laptop Accessories"), null);
  assert.equal(thumb("https://other.com/a.png"), "https://other.com/a.png");
});
test("signing in never forwards to another website", () => {
  const go = (next) => {
    globalThis.window = { location: { origin: "https://shop.test", search: `?next=${encodeURIComponent(next)}` } };
    return nextPage("/");
  };
  for (const bad of ["//evil.com", "/\\evil.com", "/\t/evil.com", "https://evil.com", "javascript:alert(1)", "/.//evil.com", ""]) assert.equal(go(bad), "/", bad);
  assert.equal(go("/product/x?a=1"), "/product/x?a=1");
});

const now = new Date(2026, 0, 31, 12);
const order = (day, values = {}) => ({ orderId: `o${day}`, createdAt: new Date(2026, 0, day, 10), status: "delivered", totalAmount: 1000, user: { id: "u1" }, items: [{ productId: "3", productName: "Logitech", quantity: 1, price: 1000 }], ...values });

test("sales leave out cancelled orders and compare equal periods", () => {
  const data = analyse({ orders: [order(31), order(30, { status: "cancelled" }), order(20, { totalAmount: 500 })], products: goods, range: "7d", now });
  assert.equal(data.current.revenue, 1000);
  assert.equal(data.previous.revenue, 500);
  assert.equal(data.cancelled, 1);
  assert.equal(data.returning, 1);
  assert.equal(data.trend.length, 7);
  assert.equal(data.trend.reduce((total, day) => total + day.revenue, 0), 1000);
});
test("an empty shop gives zeros, not errors", () => {
  const data = analyse({ now });
  assert.equal(data.current.average, 0);
  assert.deepEqual(data.topProducts, []);
  assert.equal(change(5, 0), null);
  assert.equal(change(50, 100), -50);
});
test("sold-out and fast-selling products are listed for restocking", () => {
  const data = analyse({ orders: [order(31, { items: [{ productId: "3", quantity: 9, price: 1 }] })], products: goods, range: "30d", now });
  assert.deepEqual(data.restock.map((item) => item.id), ["3", "1", "2"]);
  assert.deepEqual(data.idle.map((item) => item.id), ["2", "4"]);
});
test("the chart's scale always covers the highest value", () => {
  for (const high of [1, 7, 999, 12345, 1e7]) assert.ok(ticks(high).at(-1) >= high);
  assert.ok(ticks(3, true).every(Number.isInteger));
});
test("the Excel file can't run a formula hidden in a name", () => {
  const file = ordersCsv([order(5, { user: { name: "=HYPERLINK(1)", email: 'a"b' } })]);
  assert.match(file, /'=HYPERLINK\(1\)/);
  assert.match(file, /"a""b"/);
});
test("the chat knows cash on delivery, delivery charges and returns", () => {
  const says = (question) => answer(question, []).text;
  assert.match(says("Do you have cash on delivery?"), /Cash on delivery/);
  assert.match(says("How much are the delivery charges?"), /separate/);
  assert.match(says("What is your return policy?"), /delivery rider/);
  assert.match(says("my headset came broken"), /delivery rider/);
});

test("every ready product can be saved as it is and has real photos", () => {
  assert.equal(new Set(READY_PRODUCTS.map((item) => item.name)).size, READY_PRODUCTS.length);
  for (const item of READY_PRODUCTS) {
    const saved = readProduct({ ...item, images: item.photos, price: "1", stock: "1" });
    assert.deepEqual(saved.features, item.features, item.name);
    assert.equal(saved.images.length, item.photos.length, item.name);
    assert.ok(item.photos.length >= 2 && item.features.length >= 5, item.name);
    assert.equal(item.stock, undefined, "stock is the shop's to fill in");
  }
});

test("a ready product is hidden once the shop sells that model", () => {
  const item = READY_PRODUCTS.find(({ model }) => model === "W70 Max");
  const fg10 = READY_PRODUCTS.find(({ model }) => model === "FG10");
  assert.equal(alreadySold(item, [{ name: "bloody W70-Max mouse" }]), true);
  assert.equal(alreadySold(item, [{ name: "Bloody W70 Pro" }, { name: "Other W70 Max" }]), false);
  assert.equal(alreadySold(fg10, [{ name: "A4Tech Fstyler FG1010 Wireless Keyboard and Mouse Set" }]), false);
  assert.ok(READY_PRODUCTS.every((one) => alreadySold(one, [one])));
  assert.ok(READY_PRODUCTS.every((one) => READY_PRODUCTS.every((two) => one === two || !alreadySold(one, [two]))));
});

test("a ready product starts at the market price plus 5 percent", () => {
  assert.equal(suggestedPrice({ market: 5000 }), 5250);
  assert.equal(suggestedPrice({ market: 4895 }), 5140);
  assert.equal(suggestedPrice({}), "");
  for (const item of READY_PRODUCTS.filter(({ market }) => market)) assert.ok(Math.abs(suggestedPrice(item) - item.market * 1.05) <= 5, item.name);
});

test("the built-in answers keep to a budget", () => {
  const list = [{ _id: "x", name: "Cheap Headset", category: "Headsets", stock: 1, salePrice: 5000 }, { _id: "y", name: "Dear Headset", category: "Headsets", stock: 1, salePrice: 9000 }];
  assert.deepEqual(answer("Which headset is best under Rs. 8,000?", list).products.map((item) => item._id), ["x"]);
});

test("highest rated puts the best reviewed first and products without reviews last", () => {
  const list = [{ n: "none, old", createdAt: "2026-01-01" }, { n: "4 stars", rating: 4, ratingCount: 9 }, { n: "none, new", createdAt: "2026-05-01" }, { n: "5 from one", rating: 5, ratingCount: 1 }, { n: "5 from three", rating: 5, ratingCount: 3 }];
  assert.deepEqual(list.sort(byRating).map((item) => item.n), ["5 from three", "5 from one", "4 stars", "none, new", "none, old"]);
});
