"use client";
import { useCallback, useState } from "react";
import ProductCard from "./ProductCard";
import QuickLook from "./QuickLook";

export default function ProductGrid({ products, top = false }) {
  const [quick, setQuick] = useState(null);
  const close = useCallback(() => setQuick(null), []);
  return (
    <>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
        {products.map((product, index) => <ProductCard key={product._id} product={product} onQuick={setQuick} soon={top && index < 4} />)}
      </div>
      {quick && <QuickLook key={quick._id} product={quick} onClose={close} />}
    </>
  );
}
