import { getCatalog } from "@/app/lib/catalog";
import { productHref, rupees, shortCategory } from "@/app/lib/format";
import { HELP } from "@/app/lib/help";
import { SITE_URL, STORE, STORE_NAME } from "@/app/lib/store";

export const dynamic = "force-dynamic";
const line = (value) => String(value).replace(/[\r\n\[\]]+/g, " ").trim();

// A plain text summary of the store for AI tools.
export async function GET() {
  const products = (await getCatalog()).products || [];
  const groups = Object.groupBy ? Object.groupBy(products, (item) => item.category) : { Products: products };
  const text = [
    `# ${STORE_NAME}`,
    `> Computer accessories shop at ${STORE.street}, ${STORE.city}, Pakistan. Phone ${STORE.phone}. Prices are in Pakistani rupees.`,
    ...Object.entries(groups).map(([category, items]) => `## ${line(shortCategory(category))}\n${items.map((item) => `- [${line(item.name)}](${SITE_URL}${productHref(item)}): ${rupees(item.salePrice)}, ${item.stock > 0 ? "in stock" : "out of stock"}`).join("\n")}`),
    `## Help\n${HELP.map(([question, answer]) => `- ${question} ${answer}`).join("\n")}`,
  ].join("\n\n");
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
