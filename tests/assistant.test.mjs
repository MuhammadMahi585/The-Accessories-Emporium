import assert from "node:assert/strict";
import test from "node:test";
import { codeReader, hidePrivate, instructions, pieces, readChat, shopFacts, transcript } from "@/app/lib/assistant";

const goods = [
  { _id: "a1", name: "Bloody W70 Mouse", category: "Mouse", price: 5000, salePrice: 4500, offPercent: 10, stock: 2, description: "A mouse.", features: ["DPI: 12000"] },
  { _id: "b2", name: "Old Headset", category: "Headsets | Headphones", price: 900, salePrice: 900, offPercent: 0, stock: 0, rating: 4.5, ratingCount: 2 },
];

test("the model is told the real price, stock, rating and offers", () => {
  const { lines, deals } = shopFacts(goods, [{ title: "Sale", kind: "percent", value: 10, scope: "all", minOrder: 20000, code: "CR10" }]);
  assert.match(lines[0], /^\[\[1\]\] Bloody W70 Mouse \| Mouse \| Rs\. 4,500 \(was Rs\. 5,000\) \| 2 in stock .*DPI: 12000/);
  assert.match(lines[1], /OUT OF STOCK \| rated 4\.5 of 5 by 2/);
  assert.equal(deals[0], "Sale: 10% off on all products, for orders from Rs. 20,000, code CR10");
  assert.match(instructions(goods, []), /0304 2454893/);
});
test("a very large shop still fits", () => {
  const many = Array.from({ length: 900 }, (_, index) => ({ ...goods[0], _id: String(index), description: "x".repeat(1100) }));
  const { lines } = shopFacts(many, []);
  assert.equal(lines.length, 900);
  assert.ok(lines.join("\n").length < 200000);
});
test("private numbers and emails never leave the site, prices do", () => {
  assert.equal(hidePrivate("call 0300-1234567 or a.b@c.com"), "call [removed] or [removed]");
  assert.equal(hidePrivate("+92 300 1234567 and 4111 1111 1111 1111"), "[removed] and [removed]");
  assert.equal(hidePrivate("mouse under 6,000 not 12000"), "mouse under 6,000 not 12000");
});
test("only plain messages are read, and the last one is the customer's", () => {
  assert.deepEqual(readChat([{ mine: true, text: " hi " }]), [{ mine: true, text: "hi" }]);
  assert.equal(readChat(Array.from({ length: 30 }, () => ({ mine: true, text: "x".repeat(999) }))).length, 8);
  assert.equal(readChat([{ mine: true, text: "x".repeat(999) }])[0].text.length, 300);
  for (const bad of [null, [], "hi", [{ mine: false, text: "hi" }], [{ mine: true, text: { $ne: 1 } }], [null], [{ mine: true, text: " " }]]) assert.throws(() => readChat(bad), { status: 400 });
  assert.match(transcript([{ mine: true, text: "a" }, { mine: false, text: "b" }, { mine: true, text: "c" }]), /Customer: a\nBeat: b\n\nThe customer now says:\nc/);
});
test("product codes become products, even when they arrive in halves", () => {
  for (const parts of [["The **W70** [[1]] is good, [[9]] not."], ["The W70 ", "[", "[1", "]", "] is good, [[9]] not."], [..."The W70 [[1]] is good, [[9]] not."]]) {
    const read = codeReader(goods);
    const out = [...parts.map((part) => read(part)), read("", true)];
    assert.equal(out.map((part) => part.text).join(""), "The W70 is good, not.");
    assert.deepEqual(out.flatMap((part) => part.products), ["a1"]);
  }
  const read = codeReader(goods);
  assert.equal(read("a [b] c").text + read("", true).text, "a [b] c");
});
test("the reply is read piece by piece, thoughts are left out and errors stop it", async () => {
  const bytes = async function* (value) { const all = new TextEncoder().encode(value); for (let at = 0; at < all.length; at += 7) yield all.slice(at, at + 7); };
  const line = (value) => `event: x\ndata: ${JSON.stringify(value)}\n\n`;
  const good = line({ event_type: "step.delta", delta: { type: "thought_signature", signature: "zz" } }) + line({ event_type: "step.start", step: { type: "model_output", content: [{ type: "text", text: "السلام " }] } }) + line({ event_type: "step.delta", delta: { type: "text", text: "hello" } }) + "data: [DONE]\n\n";
  const out = [];
  for await (const piece of pieces(bytes(good))) out.push(piece);
  assert.equal(out.join(""), "السلام hello");
  await assert.rejects(async () => { for await (const piece of pieces(bytes(line({ event_type: "error", error: { code: "gateway_timeout" } })))) void piece; }, /gateway_timeout/);
  await assert.rejects(async () => { for await (const piece of pieces(bytes(line({ event_type: "interaction.completed", interaction: { status: "incomplete" } })))) void piece; }, /ended early/);
});
