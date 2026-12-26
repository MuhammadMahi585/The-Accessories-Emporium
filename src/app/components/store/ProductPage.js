"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { FiHeart } from "react-icons/fi";
import { useStore } from "@/app/context/StoreContext";
import { DELIVERY_PAGE, RETURN_NOTE } from "@/app/lib/delivery";
import { rupees, SHOP, shopHref, shortCategory } from "@/app/lib/format";
import Countdown from "./Countdown";
import Features from "./Features";
import Gallery from "./Gallery";
import Price from "./Price";
import ProductGrid from "./ProductGrid";
import QuantityPicker from "./QuantityPicker";
import Reviews, { Stars } from "./Reviews";
import StoreShell from "./StoreShell";

function ProductDetail({ data, reload }) {
  const { product, related, reviews } = data;
  const { addToCart, wishlist, toggleWish } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const saved = wishlist.includes(product._id);
  const inStock = product.stock > 0;
  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  // Some older products only have a placeholder such as "8" or "usb" here.
  const description = product.description?.trim().length > 12 ? product.description : "";

  const add = async () => {
    setAdding(true);
    await addToCart(product, quantity);
    setAdding(false);
  };

  return (
    <div className="section-shell flex flex-col gap-20 pb-20 pt-6">
      <div>
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap gap-2 text-[15px] text-[var(--ink-soft)]">
          <Link href={SHOP} className="hover:underline">Shop</Link><span aria-hidden="true">/</span>
          <Link href={shopHref({ category: product.category })} className="hover:underline">{shortCategory(product.category)}</Link>
        </nav>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
          <div className="min-w-0 lg:sticky lg:top-24 lg:self-start"><Gallery product={product} /></div>
          <div className="flex min-w-0 flex-col items-start gap-6">
            <div>
              <h1 className="display text-3xl sm:text-[2.6rem]">{product.name}</h1>
              {average > 0 && <p className="mt-3 flex items-center gap-2"><Stars value={average} />{average.toFixed(1)} from {reviews.length} {reviews.length === 1 ? "review" : "reviews"}</p>}
            </div>
            {description && <p className="max-w-prose whitespace-pre-line text-lg leading-relaxed">{description}</p>}
            <div>
              <Price product={product} large />
              {product.offPercent > 0 && (
                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="rounded bg-[var(--sale)] px-2 py-1 text-[15px] font-bold text-white">{product.offPercent}% off</span>
                  You save {rupees(product.listPrice - product.salePrice)}
                  {product.offerTitle && <span className="text-[var(--ink-soft)]">{product.offerTitle}</span>}
                </p>
              )}
              <Countdown endsAt={product.offerEndsAt} className="mt-2 block font-semibold" />
            </div>
            <p className={product.stock > 5 ? "" : "font-semibold text-[var(--sale)]"}>{!inStock ? "Out of stock" : product.stock > 5 ? "In stock" : `Only ${product.stock} left`}</p>
            <div className="flex w-full flex-wrap gap-3">
              {inStock && <QuantityPicker value={quantity} max={product.stock} onChange={setQuantity} />}
              <button type="button" disabled={!inStock || adding} onClick={add} className="h-12 flex-1 whitespace-nowrap rounded-full bg-[var(--sun)] px-8 text-lg font-bold hover:bg-[var(--ink)] hover:text-white disabled:bg-[var(--surface-2)] disabled:text-[var(--ink-soft)]">
                {!inStock ? "Out of stock" : adding ? "Adding" : "Add to cart"}
              </button>
              <button type="button" aria-pressed={saved} aria-label={saved ? "Remove from wishlist" : "Save to wishlist"} onClick={() => toggleWish(product._id)} className="flex h-12 w-12 items-center justify-center rounded-full border border-[#8a8a86] text-xl">
                <FiHeart className={saved ? "fill-[var(--sale)] text-[var(--sale)]" : ""} />
              </button>
            </div>
            <dl className="flex w-full flex-col gap-3 rounded-2xl bg-[var(--surface-2)] p-5">
              <div><dt className="font-bold">Payment</dt><dd>Cash on delivery, JazzCash, EasyPaisa or bank transfer.</dd></div>
              <div><dt className="font-bold">Delivery</dt><dd>Delivery charges are separate from the price.</dd></div>
              <div><dt className="font-bold">Returns</dt><dd>{RETURN_NOTE} <Link href={DELIVERY_PAGE} className="underline">Read more</Link></dd></div>
            </dl>
            <p className="text-[var(--ink-soft)]">Questions? Call <a href="tel:+923042454893" className="font-semibold text-[var(--ink)] underline">0304 2454893</a>.</p>
            <Features items={product.features} />
          </div>
        </div>
      </div>
      <Reviews productId={product._id} reviews={reviews} onSaved={reload} />
      {related.length > 0 && (
        <section>
          <h2 className="display mb-6 text-3xl">More {shortCategory(product.category).toLowerCase().replace("usb", "USB")}</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}

export default function ProductPage({ initial }) {
  const id = initial.product._id;
  const { rememberView } = useStore();
  const [data, setData] = useState(initial);

  // After a new review. If this fails the page simply keeps what it already shows.
  const load = useCallback(() => axios.get(`/api/products/${id}`).then((response) => setData(response.data)).catch(() => {}), [id]);

  useEffect(() => rememberView(id), [id, rememberView]);

  return (
    <StoreShell>
      <ProductDetail data={data} reload={load} />
    </StoreShell>
  );
}
