import assert from "node:assert/strict";
import test from "node:test";
import { readDetails } from "@/app/lib/productDetails";
import { readProduct } from "@/app/lib/productInput";

const page = { type: "web_search_tool_result", content: [{ url: "https://www.kingston.com/x", title: "Kingston" }, { url: "http://plain.example", title: "Not secure" }] };
const answer = (data) => [page, { type: "text", text: "A note first" }, { type: "text", text: typeof data === "string" ? data : JSON.stringify(data) }];

test("only pages that the search returned are named as sources", () => {
  const details = readDetails(answer({ found: true, description: "A small drive.", features: ["Storage: 64 GB", " "], sources: ["https://www.kingston.com/x", "https://made-up.example", "javascript:alert(1)", "http://plain.example"] }));
  assert.deepEqual(details, { description: "A small drive.", features: ["Storage: 64 GB"], sources: [{ url: "https://www.kingston.com/x", title: "Kingston" }] });
});
test("an unknown product or a broken answer is never saved as a description", () => {
  assert.throws(() => readDetails(answer({ found: false, description: "Maybe", features: ["Storage: 1 GB"], sources: [] })), { status: 404 });
  assert.throws(() => readDetails(answer('{"found":tr')), { status: 502 });
  assert.throws(() => readDetails([]), { status: 502 });
});
test("features are trimmed, limited in number and cut to length", () => {
  const { features } = readProduct({ features: ["  Storage: 64 GB ", "", ...Array(20).fill("x".repeat(400))] }, { partial: true });
  assert.equal(features[0], "Storage: 64 GB");
  assert.equal(features.length, 12);
  assert.ok(features.every((line) => line && line.length <= 160));
});
