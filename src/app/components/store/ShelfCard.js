"use client";
import Link from "next/link";
import { FiShoppingCart } from "react-icons/fi";
import { useStore } from "@/app/context/StoreContext";
import { photoOf, productHref, rupees, thumb } from "@/app/lib/format";

// The product card on the home page.
export default function ShelfCard({ product }) {
  const { addToCart } = useStore();
  const { offPercent, stock } = product;
  return (
    <article className="shelf-card relative flex h-full min-w-0 flex-col">
      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-6">
        <img src={thumb(photoOf(product))} data-photo={product._id} alt="" loading="lazy" className="max-h-full max-w-full object-contain transition-transform duration-300" />
      </div>
      {offPercent > 0 && <span className="absolute left-3 top-3 rounded-full bg-[var(--sale)] px-3 py-1 text-sm font-bold text-white">{offPercent}% off</span>}
      <h3 className="mt-4 line-clamp-2 flex-1 leading-snug [overflow-wrap:anywhere]"><Link href={productHref(product)} className="after:absolute after:inset-0 after:content-['']">{product.name}</Link></h3>
      <div className="flex items-start justify-between gap-2 pt-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <strong className={`text-lg sm:text-xl ${offPercent ? "text-[var(--sale)]" : ""}`}>{rupees(product.salePrice)}</strong>
            {offPercent > 0 && <s className="text-[15px] text-[var(--ink-soft)]"><span className="sr-only">Was </span>{rupees(product.listPrice)}</s>}
          </p>
          {stock <= 5 && <p className="text-[15px] text-[var(--sale)]">{stock > 0 ? `Only ${stock} left` : "Out of stock"}</p>}
        </div>
        {stock > 0 && <button type="button" aria-label={`Add ${product.name} to cart`} onClick={() => addToCart(product)} className="relative z-[1] flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--sun)] text-lg hover:bg-[var(--ink)] hover:text-white"><FiShoppingCart aria-hidden="true" /></button>}
      </div>
    </article>
  );
}
