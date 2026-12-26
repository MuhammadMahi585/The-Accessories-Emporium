import AdminRedirect from "../components/shared/AdminRedirect";
import ShopPage from "../components/store/ShopPage";
import { getCatalog } from "../lib/catalog";
import { shopHref, shortCategory } from "../lib/format";
import { listData, StructuredData } from "../lib/seo";
import { STORE } from "../lib/store";

export const dynamic = "force-dynamic";
const one = (value) => (Array.isArray(value) ? value[0] : value) || "";

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const { products } = await getCatalog();
  const category = products?.find((item) => item.category === one(params.category))?.category;
  const name = category ? shortCategory(category) : "";
  const title = name ? `${name} in ${STORE.city}` : one(params.sale) ? "Computer accessories on sale" : "All computer accessories";
  return {
    title,
    description: `${name || "Computer accessories"} with prices and stock. Order online or visit us at ${STORE.street}, ${STORE.city}.`,
    alternates: { canonical: category ? shopHref({ category }) : one(params.sale) ? shopHref({ sale: "1" }) : shopHref() },
    // Search results inside the shop would only be copies of the same pages.
    ...(one(params.q) ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function Shop({ searchParams }) {
  const params = await searchParams;
  const { products } = await getCatalog();
  const category = one(params.category);
  return (
    <>
      <AdminRedirect />
      {products && <StructuredData data={listData(products.filter((item) => !category || item.category === category))} />}
      <ShopPage initial={products} />
    </>
  );
}
