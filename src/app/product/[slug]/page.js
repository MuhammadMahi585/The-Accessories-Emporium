import { notFound, permanentRedirect } from "next/navigation";
import ProductPage from "../../components/store/ProductPage";
import { getProductPage } from "../../lib/catalog";
import { photoOf, productHref, rupees } from "../../lib/format";
import { productData, StructuredData, summaryOf } from "../../lib/seo";

export const dynamic = "force-dynamic";
// The address is a readable name followed by the product's id.
const idOf = async (params) => (await params).slug.match(/(?:^|-)([a-f\d]{24})$/i)?.[1] || "";

export async function generateMetadata({ params }) {
  const page = await getProductPage(await idOf(params)).catch(() => null);
  if (!page) return { title: "Product not found", robots: { index: false } };
  const { product } = page;
  const title = `${product.name}, ${rupees(product.salePrice)}`;
  return {
    title,
    description: summaryOf(product),
    alternates: { canonical: productHref(product) },
    openGraph: { title, description: summaryOf(product), url: productHref(product), type: "website", images: [photoOf(product)] },
    twitter: { card: "summary_large_image", title, description: summaryOf(product), images: [photoOf(product)] },
  };
}

export default async function Product({ params }) {
  const id = await idOf(params);
  const page = await getProductPage(id);
  if (!page) notFound();
  // One address per product, so its links and ranking are never split.
  if (`/product/${(await params).slug}` !== productHref(page.product)) permanentRedirect(productHref(page.product));
  return (
    <>
      <StructuredData data={productData(page)} />
      <ProductPage key={id} initial={page} />
    </>
  );
}
