"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { useStore } from "@/app/context/StoreContext";
import { SHOP } from "@/app/lib/format";
import ProductGrid from "../../store/ProductGrid";
import StoreShell from "../../store/StoreShell";

export default function WishlistPage() {
  const { wishlist } = useStore();
  const [products, setProducts] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    axios.get("/api/products").then(({ data }) => setProducts(data.data)).catch(() => setFailed(true));
  }, []);

  const saved = wishlist.map((id) => products?.find((item) => item._id === id)).filter(Boolean);

  return (
    <StoreShell>
      <div className="section-shell min-h-[60vh] py-10">
        <h1 className="display text-3xl sm:text-4xl">Wishlist</h1>
        <p className="mb-8 mt-1 text-[var(--ink-soft)]">Saved on this device.</p>
        {failed && <p role="alert">Your wishlist didn't load. Refresh the page to try again.</p>}
        {products && (saved.length ? <ProductGrid products={saved} /> : (
          <div className="rounded-lg bg-[var(--surface-2)] px-6 py-16 text-center">
            <p className="text-xl font-bold">Nothing saved yet</p>
            <p className="mt-1">Tap the heart on a product to keep it here.</p>
            <Link href={SHOP} className="brand-button mt-5 inline-flex h-11 items-center rounded-md px-6 font-semibold">Browse products</Link>
          </div>
        ))}
      </div>
    </StoreShell>
  );
}
