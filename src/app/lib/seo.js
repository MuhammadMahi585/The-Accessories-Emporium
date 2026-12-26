import { photoOf, productHref, shortCategory } from "./format";
import { SITE_URL, STORE, STORE_NAME } from "./store";

const absolute = (path) => new URL(path, `${SITE_URL}/`).href;
const STORE_ID = `${SITE_URL}/#store`;

export const storeData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ComputerStore",
      "@id": STORE_ID,
      name: STORE_NAME,
      url: SITE_URL,
      image: absolute("/opengraph-image"),
      telephone: STORE.phoneLink,
      address: { "@type": "PostalAddress", streetAddress: STORE.street, addressLocality: STORE.city, addressCountry: STORE.country },
      currenciesAccepted: "PKR",
      paymentAccepted: "Cash on delivery, JazzCash, EasyPaisa, bank transfer",
      sameAs: [STORE.facebook, STORE.instagram],
    },
    {
      "@type": "WebSite",
      name: STORE_NAME,
      url: SITE_URL,
      publisher: { "@id": STORE_ID },
      potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/shop?q={search_term_string}`, "query-input": "required name=search_term_string" },
    },
  ],
};

export const summaryOf = (product) => {
  const written = product.description?.replace(/\s+/g, " ").trim() || "";
  // Some older products only have a placeholder such as "8" or "usb" here.
  const text = written.length > 12 ? written : `${product.name} at ${STORE_NAME}, ${STORE.city}. ${product.stock > 0 ? "In stock" : "Out of stock"}. Pay by cash on delivery, JazzCash, EasyPaisa or bank transfer.`;
  return text.length > 158 ? `${text.slice(0, 155).replace(/\s+\S*$/, "")}...` : text;
};

const crumbs = (...items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], index) => ({ "@type": "ListItem", position: index + 1, name, item: absolute(path) })),
});

export function productData({ product, reviews }) {
  const link = absolute(productHref(product));
  const photos = [...new Set([photoOf(product), ...(product.images || [])])].map(absolute);
  const average = reviews.length && reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: summaryOf(product),
      sku: String(product._id),
      category: shortCategory(product.category),
      image: photos,
      url: link,
      offers: {
        "@type": "Offer",
        url: link,
        price: product.salePrice,
        priceCurrency: "PKR",
        availability: `https://schema.org/${product.stock > 0 ? "InStock" : "OutOfStock"}`,
        ...(product.offerEndsAt ? { priceValidUntil: product.offerEndsAt.slice(0, 10) } : {}),
        seller: { "@id": STORE_ID },
      },
      // Only real customer reviews are ever sent to search engines.
      ...(reviews.length
        ? {
            aggregateRating: { "@type": "AggregateRating", ratingValue: Number(average.toFixed(1)), reviewCount: reviews.length },
            review: reviews.slice(0, 5).map((review) => ({ "@type": "Review", author: { "@type": "Person", name: review.name || "Customer" }, datePublished: review.createdAt, reviewRating: { "@type": "Rating", ratingValue: review.rating }, ...(review.comment ? { reviewBody: review.comment } : {}) })),
          }
        : {}),
    },
    crumbs(["Shop", "/shop"], [shortCategory(product.category), `/shop?category=${encodeURIComponent(product.category)}`], [product.name, productHref(product)]),
  ];
}

export const listData = (products) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  numberOfItems: products.length,
  itemListElement: products.slice(0, 50).map((product, index) => ({ "@type": "ListItem", position: index + 1, name: product.name, url: absolute(productHref(product)) })),
});

// "<" is written as a code so a product name can never close the script and run its own.
export function StructuredData({ data }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
