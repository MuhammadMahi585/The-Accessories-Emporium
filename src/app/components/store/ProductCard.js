"use client";
import Link from "next/link";
import { FiEye, FiHeart } from "react-icons/fi";
import { useStore } from "@/app/context/StoreContext";
import { photoOf, productHref, thumb } from "@/app/lib/format";
import Price from "./Price";
import { Stars } from "./Reviews";
import TiltCard from "./TiltCard";

export default function ProductCard({ product, onQuick, soon }) {
  const { addToCart, wishlist, toggleWish } = useStore();
  const saved = wishlist.includes(product._id);
  const inStock = product.stock > 0;

  return (
    <article className="flex min-w-0 flex-col gap-3">
      <TiltCard className="relative" innerClassName="relative overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
        <Link href={productHref(product)} aria-label={product.name} className="flex aspect-square items-center justify-center p-5 sm:p-7">
          <img src={thumb(photoOf(product))} data-photo={product._id} alt="" loading={soon ? "eager" : "lazy"} fetchPriority={soon ? "high" : undefined} className="tilt-pop max-h-full max-w-full object-contain" />
        </Link>
        {product.offPercent > 0 && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-[var(--sale)] px-3 py-1 text-sm font-bold text-white">{product.offPercent}% off</span>
        )}
        {product.spinImages?.length > 1 && (
          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-[var(--sun)] px-3 py-1 text-sm font-bold">360° view</span>
        )}
        <button
          type="button"
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={saved}
          onClick={() => toggleWish(product._id)}
          className="absolute right-0 top-0 isolate flex h-11 w-11 items-center justify-center text-lg sm:right-1 sm:top-1 sm:text-xl"
        >
          <span aria-hidden="true" className="absolute inset-1.5 -z-[1] rounded-full bg-white/90" />
          <FiHeart className={saved ? "fill-[var(--sale)] text-[var(--sale)]" : ""} />
        </button>
        {onQuick && (
          <button type="button" aria-label={`Quick look at ${product.name} in 3D`} onClick={() => onQuick(product)} className="absolute bottom-1 right-1 hidden h-11 w-11 items-center justify-center text-xl sm:flex"><FiEye /></button>
        )}
      </TiltCard>

      <h3 className="flex-1 leading-snug [overflow-wrap:anywhere]">
        <Link href={productHref(product)} className="hover:underline">{product.name}</Link>
      </h3>
      {product.ratingCount > 0 && <p className="-mt-1 flex items-center gap-2 text-[15px]"><Stars value={product.rating} /><span>({product.ratingCount})</span></p>}
      <div>
        <Price product={product} />
        <p className={`text-[15px] ${inStock && product.stock > 5 ? "text-[var(--ink-soft)]" : "text-[var(--sale)]"}`}>
          {!inStock ? "Out of stock" : product.stock > 5 ? "In stock" : `Only ${product.stock} left`}
        </p>
      </div>
      <button
        type="button"
        disabled={!inStock}
        onClick={() => addToCart(product)}
        className="h-11 rounded-full bg-[var(--sun)] font-semibold transition-colors hover:bg-[var(--ink)] hover:text-white disabled:bg-[var(--surface-2)] disabled:text-[var(--ink-soft)]"
      >
        {inStock ? "Add to cart" : "Out of stock"}
      </button>
    </article>
  );
}
