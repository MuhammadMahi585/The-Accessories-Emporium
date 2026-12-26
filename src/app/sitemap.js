import { getCatalog } from "./lib/catalog";
import { DELIVERY_PAGE } from "./lib/delivery";
import { productHref, shopHref } from "./lib/format";
import { SITE_URL } from "./lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const products = (await getCatalog()).products || [];
  const categories = [...new Set(products.map((item) => item.category))];
  // XML needs "&" written out in full.
  const link = (path) => `${SITE_URL}${path}`.replace(/&/g, "&amp;");
  return [
    { url: link("/") },
    { url: link("/shop") },
    { url: link("/help") },
    { url: link(DELIVERY_PAGE) },
    ...categories.map((category) => ({ url: link(shopHref({ category })) })),
    ...products.map((product) => ({ url: link(productHref(product)), ...(product.updatedAt || product.createdAt ? { lastModified: product.updatedAt || product.createdAt } : {}) })),
  ];
}
