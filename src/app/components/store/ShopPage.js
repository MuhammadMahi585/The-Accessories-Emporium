"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import StoreShell from "./StoreShell";
import ProductGrid from "./ProductGrid";
import ProductOrbit from "./ProductOrbit";
import { byRating, photoOf, shopHref, shortCategory, thumb } from "@/app/lib/format";
import { brandOf, menuView } from "@/app/lib/menu";
import { searchProducts } from "@/app/lib/search";

const sorts = {
  newest: ["Newest", (a, b) => new Date(b.createdAt) - new Date(a.createdAt)],
  rating: ["Highest rated", byRating],
  low: ["Price, low to high", (a, b) => a.salePrice - b.salePrice],
  high: ["Price, high to low", (a, b) => b.salePrice - a.salePrice],
  discount: ["Biggest discount", (a, b) => b.offPercent - a.offPercent],
};

function Shop({ initial }) {
  const router = useRouter();
  const params = useSearchParams();
  const [products, setProducts] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [shelf, setShelf] = useState(false);

  const category = params.get("category") || "";
  const query = params.get("q") || "";
  const brand = params.get("brand") || "";
  const onSale = params.get("sale") === "1";
  const sort = sorts[params.get("sort")] ? params.get("sort") : "newest";

  useEffect(() => {
    if (initial) return;
    axios.get("/api/products").then(({ data }) => setProducts(data.data)).catch(() => setFailed(true));
  }, [initial]);

  // Filters live in the address, so a filtered page can be shared or bookmarked.
  const go = (changes) => {
    const next = { ...Object.fromEntries(params), ...changes };
    router.replace(shopHref(Object.fromEntries(Object.entries(next).filter(([, value]) => value))), { scroll: false });
  };

  const categories = useMemo(() => [...new Set((products || []).map((item) => item.category))].sort(), [products]);
  const brands = useMemo(() => menuView((products || []).filter((item) => !category || item.category === category))[0]?.brands || [], [products, category]);
  const { items: matching, fixed, mentioned } = useMemo(() => (query.trim() ? searchProducts(query, products || []) : { items: products || [], fixed: "", mentioned: false }), [products, query]);
  const shown = useMemo(() => {
    return matching
      .filter((item) => !category || item.category === category)
      .filter((item) => !brand || brandOf(item.name) === brand)
      .filter((item) => !onSale || item.offPercent > 0)
      .filter((item) => !inStockOnly || item.stock > 0)
      .filter((item) => !maxPrice || item.salePrice <= Number(maxPrice))
      .sort(sorts[sort][1]);
  }, [matching, category, brand, onSale, inStockOnly, maxPrice, sort]);

  const title = query ? `Results for “${fixed || query}”` : brand ? `${brand}${category ? ` ${shortCategory(category).toLowerCase()}` : ""}` : onSale ? "On sale" : category ? shortCategory(category) : "All products";
  const chip = (active) => `flex h-14 shrink-0 items-center gap-3 rounded-full pl-2 pr-5 font-semibold ${active ? "bg-[var(--ink)] text-white" : "bg-[var(--surface-2)] hover:bg-[var(--sun)]"}`;
  const field = "h-11 rounded-full border border-[#8a8a86] bg-white px-4 text-base";
  const clear = () => {
    setMaxPrice("");
    setInStockOnly(false);
    router.replace(shopHref(), { scroll: false });
  };

  return (
    <>
    <div className="section-shell pb-20 pt-7 sm:pt-10">
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <h1 className="display text-4xl sm:text-5xl">{title}</h1>
        <p aria-live="polite" className="text-lg text-[var(--ink-soft)]">{products ? `${shown.length} ${shown.length === 1 ? "product" : "products"}` : "Loading products"}</p>
      </div>
      {fixed && <p className="mt-2 text-lg">Nothing matched “{query}”, so we looked for “{fixed}”.</p>}
      {mentioned && <p className="mt-2 text-lg">No product is called “{query}”. These mention it in their details.</p>}

      <div role="group" aria-label="Category" className="no-scrollbar mt-6 flex gap-2.5 overflow-x-auto">
        <button type="button" aria-pressed={!category} onClick={() => go({ category: "", brand: "" })} className={`${chip(!category)} !pl-5`}>All</button>
        {categories.map((name) => (
          <button key={name} type="button" aria-pressed={category === name} onClick={() => go({ category: name, brand: "" })} className={chip(category === name)}>
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-white p-1"><img src={thumb(photoOf(products.find((item) => item.category === name)), 128)} alt="" className="max-h-full max-w-full object-contain" /></span>{shortCategory(name)}
          </button>
        ))}
      </div>

      <div className="mb-8 mt-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-y border-[var(--line)] py-4">
        <div role="group" aria-label="Layout" className="flex rounded-full bg-[var(--surface-2)] p-1">
          {[[false, "Grid"], [true, "3D shelf"]].map(([value, label]) => (
            <button key={label} type="button" aria-pressed={shelf === value} onClick={() => setShelf(value)} className={`h-10 rounded-full px-5 font-semibold ${shelf === value ? "bg-[var(--ink)] text-white" : "hover:bg-[var(--line)]"}`}>{label}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          {(brands.length > 1 || brand) && (
            <label className="flex items-center gap-2">Brand
              <select value={brand} onChange={(event) => go({ brand: event.target.value })} className={field}>
                <option value="">All</option>
                {[...new Set([...brands.map((item) => item.name), ...(brand ? [brand] : [])])].map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
          )}
          <label className="flex h-11 items-center gap-2"><input type="checkbox" checked={onSale} onChange={(event) => go({ sale: event.target.checked ? "1" : "" })} className="h-5 w-5 accent-[var(--ink)]" />On sale</label>
          <label className="flex h-11 items-center gap-2"><input type="checkbox" checked={inStockOnly} onChange={(event) => setInStockOnly(event.target.checked)} className="h-5 w-5 accent-[var(--ink)]" />In stock</label>
          <label className="flex items-center gap-2">Up to Rs.<input type="number" min="0" inputMode="numeric" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Any" className={`${field} w-28`} /></label>
          <label className="flex items-center gap-2">Sort by
            <select value={sort} onChange={(event) => go({ sort: event.target.value })} className={field}>
              {Object.entries(sorts).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
        </div>
      </div>

      {failed && <p role="alert" className="py-16 text-lg">The products didn't load. Refresh the page to try again.</p>}
      {!products && !failed && (
        <div aria-hidden="true" className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => <div key={index} className="h-80 rounded-md bg-[var(--surface-2)]" />)}
        </div>
      )}
      {shown.length > 0 && <h2 className="sr-only">Products</h2>}
      {products && shown.length > 0 && (shelf ? <ProductOrbit key={shown.map((item) => item._id).join()} products={shown} /> : <ProductGrid products={shown} top />)}
      {products && !shown.length && (
        <div className="rounded-3xl bg-[var(--surface-2)] px-6 py-16 text-center">
          <p className="text-xl font-bold">{onSale ? "Nothing here is on sale right now." : "No products match."}</p>
          <button type="button" onClick={clear} className="brand-button mt-5 h-11 rounded-full px-6 font-semibold">Show all products</button>
        </div>
      )}
    </div>
    </>
  );
}

export default function ShopPage({ initial = null }) {
  return (
    <StoreShell>
      <Suspense fallback={<div className="min-h-screen" />}>
        <Shop initial={initial} />
      </Suspense>
    </StoreShell>
  );
}
