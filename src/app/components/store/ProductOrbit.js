"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";
import { useStore } from "@/app/context/StoreContext";
import { photoOf, productHref, thumb } from "@/app/lib/format";
import Price from "./Price";

// Real products on a curved 3D shelf. Drag, use the arrows, or tap a card to bring it forward.
export default function ProductOrbit({ products }) {
  const { addToCart } = useStore();
  const [active, setActive] = useState(Math.min(2, products.length - 1));
  const [shift, setShift] = useState(0);
  const drag = useRef(null);
  const moved = useRef(false);
  const last = products.length - 1;
  const go = (index) => setActive(Math.min(last, Math.max(0, index)));

  const down = (event) => {
    drag.current = { x: event.clientX, id: event.pointerId };
    moved.current = false;
  };
  const move = (event) => {
    if (!drag.current) return;
    const distance = (event.clientX - drag.current.x) / 240;
    if (Math.abs(distance) > 0.04 && !moved.current) {
      moved.current = true;
      event.currentTarget.setPointerCapture(drag.current.id);
    }
    if (moved.current) setShift(distance);
  };
  const up = () => {
    if (!drag.current) return;
    drag.current = null;
    if (moved.current) go(Math.round(active - shift));
    setShift(0);
  };
  const key = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step) {
      event.preventDefault();
      go(active + step);
    }
  };
  const arrow = "flex h-12 w-12 items-center justify-center rounded-full border border-[var(--ink)] text-xl disabled:border-[var(--line)] disabled:text-[#a5a5a1]";

  return (
    <div onKeyDown={key}>
      <div
        className="orbit relative h-[420px] cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[470px]"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(event) => {
          if (moved.current) {
            event.preventDefault();
            event.stopPropagation();
            moved.current = false;
          }
        }}
      >
        {products.map((product, index) => {
          const gap = index - active + shift;
          const far = Math.abs(gap);
          const front = index === active;
          return (
            <article
              key={product._id}
              className="orbit-card absolute left-1/2 top-2 flex w-[250px] flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-white sm:w-[310px]"
              style={{
                transform: `translateX(calc(-50% + ${gap * 74}%)) translateZ(${-Math.min(far, 4) * 150}px) rotateY(${Math.max(-55, Math.min(55, gap * -26))}deg)`,
                zIndex: 50 - Math.round(far * 10),
                opacity: far > 3.4 ? 0 : 1,
                visibility: far > 4 ? "hidden" : "visible",
                transitionDuration: shift ? "0s" : undefined,
              }}
            >
              <div className="flex h-56 items-center justify-center p-6 sm:h-72">
                <img src={thumb(photoOf(product))} data-photo={product._id} alt="" draggable={false} className="max-h-full max-w-full object-contain" />
              </div>
              <div className="flex flex-1 flex-col gap-2 border-t border-[var(--line)] p-4">
                <h3 className="truncate font-semibold">{product.name}</h3>
                <div className="flex items-center justify-between gap-2">
                  <Price product={product} />
                </div>
                {front && (
                  <div className="flex gap-2">
                    <button type="button" disabled={product.stock < 1} onClick={() => addToCart(product)} className="h-11 flex-1 whitespace-nowrap rounded-full bg-[var(--ink)] font-semibold text-white hover:bg-[#333] disabled:bg-[#767672]">{product.stock > 0 ? "Add to cart" : "Out of stock"}</button>
                    <Link href={productHref(product)} draggable={false} className="flex h-11 items-center rounded-full border border-[var(--ink)] px-4 font-semibold">View</Link>
                  </div>
                )}
              </div>
              {!front && <button type="button" tabIndex={-1} aria-label={`Bring ${product.name} forward`} onClick={() => go(index)} className="absolute inset-0" />}
            </article>
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-center gap-4">
        <button type="button" aria-label="Previous product" disabled={active === 0} onClick={() => go(active - 1)} className={arrow}><FiArrowLeft /></button>
        <p aria-live="polite" className="min-w-16 text-center tabular-nums"><span className="sr-only">{products[active]?.name}, </span>{active + 1} of {products.length}</p>
        <button type="button" aria-label="Next product" disabled={active === last} onClick={() => go(active + 1)} className={arrow}><FiArrowRight /></button>
      </div>
    </div>
  );
}
