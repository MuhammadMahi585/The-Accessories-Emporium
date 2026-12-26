import assert from "node:assert/strict";
import test from "node:test";
import { newPassword, readAddress, readEmail, readPhone } from "@/app/lib/account";
import { objectId, storedFile, text } from "@/app/lib/api";
import { fileKind } from "@/app/lib/fileKind";
import { readOffer } from "@/app/lib/offerInput";
import { readProduct, sameCategory } from "@/app/lib/productInput";

const STORED = "https://shop.public.blob.vercel-storage.com/a.png";

test("database search operators are refused wherever text is expected", () => {
  for (const value of [{ $ne: null }, ["a"], true]) assert.throws(() => text(value));
  assert.throws(() => readEmail({ $gt: "" }));
  assert.throws(() => objectId({ $ne: null }));
  assert.throws(() => objectId("123"));
  assert.equal(text("  hi  "), "hi");
  assert.equal(text("x".repeat(500), 10).length, 10);
});
test("email addresses", () => {
  assert.equal(readEmail(" Me@Shop.PK "), "me@shop.pk");
  for (const bad of ["", "me", "me@shop", "a b@c.de", "<a@b.co>", `${"a".repeat(250)}@b.co`]) assert.throws(() => readEmail(bad), undefined, bad);
});
test("weak passwords are refused", () => {
  for (const bad of ["short", "password123", "aaaaaaaa", "x".repeat(73), 12345678, null]) assert.throws(() => newPassword(bad));
  assert.equal(newPassword("Quiet-river-9"), "Quiet-river-9");
});
test("phone numbers and addresses", () => {
  assert.equal(readPhone("0300-123 4567"), "03001234567");
  assert.throws(() => readPhone("12345"));
  assert.deepEqual(readAddress({ street: " 1 A ", city: "Lahore" }), { street: "1 A", city: "Lahore", state: "", postalCode: "", country: "Pakistan" });
});
test("only the shop's own uploads count as receipts", () => {
  assert.equal(storedFile(STORED), STORED);
  for (const bad of ["", "javascript:alert(1)", "http://shop.public.blob.vercel-storage.com/a.png", "https://public.blob.vercel-storage.com.evil.com/a.png", "https://evil.com/a.png"]) assert.throws(() => storedFile(bad), undefined, bad);
});
test("a file's own bytes decide what it is", () => {
  const file = (start) => Buffer.concat([Buffer.from(start, "latin1"), Buffer.alloc(20)]);
  assert.equal(fileKind(file("\xff\xd8\xff")).extension, "jpg");
  assert.equal(fileKind(file("\x89PNG\r\n\x1a\n")).extension, "png");
  assert.equal(fileKind(file("RIFF1234WEBP")).extension, "webp");
  assert.equal(fileKind(file("%PDF-1.7")).extension, "pdf");
  assert.equal(fileKind(file("1234ftypisom")).video, true);
  for (const bad of ["<html><script>", "<svg onload=x>", "MZ", "1234ftypheic", "GIF89a"]) assert.equal(fileKind(file(bad)), null, bad);
  assert.equal(fileKind(Buffer.from("%PDF")), null);
});
test("a product needs a name, category, price and stock", () => {
  const good = { name: "Mouse", category: "Mouse", description: "Wired", price: "1500", stock: 3, images: [STORED, "javascript:alert(1)"].slice(0, 1), role: "admin" };
  const product = readProduct(good);
  assert.equal(product.price, 1500);
  assert.equal("role" in product, false);
  for (const change of [{ name: " " }, { category: "" }, { price: -1 }, { price: "" }, { price: "abc" }, { stock: 1.5 }, { discountPercent: 95 }, { images: ["javascript:alert(1)"] }, { videoUrl: "https://evil.com/v.mp4" }]) assert.throws(() => readProduct({ ...good, ...change }), undefined, JSON.stringify(change));
});
test("editing changes only what was sent", () => {
  assert.deepEqual(readProduct({ stock: 0 }, { partial: true }), { stock: 0 });
  assert.equal(sameCategory("usb drives", ["USB Drives"]), "USB Drives");
  assert.equal(sameCategory("Cables", ["USB Drives"]), "Cables");
});
test("offers that would not work are refused", () => {
  const good = { title: "Eid", value: 10, kind: "percent", code: "eid10" };
  assert.equal(readOffer(good).code, "EID10");
  for (const change of [{ title: "" }, { value: 0 }, { value: 95 }, { code: "a b" }, { kind: "amount", code: "" }, { scope: "category" }, { scope: "products", products: ["x"] }, { startsAt: "2026-02-02", endsAt: "2026-02-01" }, { endsAt: "soon" }]) assert.throws(() => readOffer({ ...good, ...change }), undefined, JSON.stringify(change));
});
