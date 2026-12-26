"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import ShelfCard from "./ShelfCard";

// One row of products that slides sideways when it doesn't fit.
export default function Shelf({ title, note, link, products }) {
  const row = useRef(null);
  const [slides, setSlides] = useState(false);

  useEffect(() => {
    const element = row.current;
    const sizes = new ResizeObserver(() => setSlides(element.scrollWidth > element.clientWidth + 4));
    sizes.observe(element);
    return () => sizes.disconnect();
  }, [products]);

  const move = (way) => row.current.scrollBy({ left: way * row.current.clientWidth * 0.8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const arrow = "flex h-11 w-11 items-center justify-center rounded-full border border-[var(--ink)] text-xl hover:bg-[var(--ink)] hover:text-white";
  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-1">
        <h2 className="display text-3xl sm:text-4xl">{title}</h2>
        {note}
        <div className="ml-auto flex items-center gap-2">
          {link && <Link href={link.href} className="flex h-11 items-center pr-2 font-semibold underline underline-offset-4">{link.label}</Link>}
          {slides && <span className="hidden gap-2 md:flex"><button type="button" aria-label={`${title}: back`} onClick={() => move(-1)} className={arrow}><FiChevronLeft /></button><button type="button" aria-label={`${title}: forward`} onClick={() => move(1)} className={arrow}><FiChevronRight /></button></span>}
        </div>
      </div>
      <ul ref={row} className="no-scrollbar -m-1 flex snap-x scroll-px-1 gap-4 overflow-x-auto p-1 sm:gap-6">
        {products.map((product) => <li key={product._id} className="w-[44vw] max-w-[200px] shrink-0 snap-start sm:w-[230px] sm:max-w-none 2xl:w-[264px]"><ShelfCard product={product} /></li>)}
      </ul>
    </section>
  );
}
