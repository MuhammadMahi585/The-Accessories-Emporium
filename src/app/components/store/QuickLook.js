"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { FiX } from "react-icons/fi";
import { useStore } from "@/app/context/StoreContext";
import { productHref } from "@/app/lib/format";
import Price from "./Price";
import ProductModel from "./ProductModel";

export default function QuickLook({ product, onClose }) {
  const { addToCart } = useStore();
  const dialog = useRef(null);

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);

  // Closed first, so the message and the flying photo aren't hidden behind the window.
  const add = () => {
    dialog.current.close();
    addToCart(product);
  };

  return (
    <dialog ref={dialog} aria-label={product.name} onClose={onClose} onClick={(event) => event.target === dialog.current && dialog.current.close()} className="quick-look">
      <div className="grid md:grid-cols-[1.2fr_1fr]">
        <ProductModel product={product} className="h-[400px] md:h-[520px]" />
        <div className="flex flex-col items-start justify-center gap-5 p-6 md:p-9">
          <h2 className="display text-2xl sm:text-3xl">{product.name}</h2>
          <Price product={product} large />
          <p className={product.stock > 5 ? "" : "font-semibold text-[var(--sale)]"}>{product.stock > 5 ? "In stock" : product.stock > 0 ? `Only ${product.stock} left` : "Out of stock"}</p>
          <div className="flex w-full flex-col gap-3">
            {product.stock > 0 && <button type="button" onClick={add} className="brand-button h-12 rounded-full font-semibold">Add to cart</button>}
            <Link href={productHref(product)} className="flex h-12 items-center justify-center rounded-full border border-[var(--ink)] font-semibold">See full details</Link>
          </div>
        </div>
      </div>
      <button type="button" aria-label="Close" onClick={() => dialog.current.close()} className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-xl text-[var(--ink)] shadow-md"><FiX /></button>
    </dialog>
  );
}
