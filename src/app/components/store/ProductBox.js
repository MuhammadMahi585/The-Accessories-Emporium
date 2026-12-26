"use client";
import { useEffect, useRef, useState } from "react";
import { FiRepeat } from "react-icons/fi";
import { photoOf, rupees, shortCategory, toneFor } from "@/app/lib/format";

// The product photo on a solid 3D box: drag or use the arrow keys to turn it, flip it for the details.
export default function ProductBox({ product, photo, className = "" }) {
  const host = useRef(null);
  const box = useRef(null);
  const turn = useRef({ y: -200, x: 6, toY: -24, toX: 6, drag: null, touched: false });
  const [back, setBack] = useState(false);
  const tone = toneFor(product.category);

  const sides = () => setBack(Math.cos((turn.current.toY * Math.PI) / 180) < 0);

  useEffect(() => {
    const state = turn.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let seconds = 0;
    const draw = (now) => {
      const step = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;
      const rate = still.matches ? 1 : 1 - Math.exp(-(state.drag ? 22 : 6) * step);
      if (!state.touched && !still.matches) seconds += step;
      state.y += (state.toY + Math.sin(seconds * 0.8) * 9 - state.y) * rate;
      state.x += (state.toX - state.x) * rate;
      if (box.current) box.current.style.transform = `rotateX(${state.x}deg) rotateY(${state.y}deg)`;
      frame = requestAnimationFrame(draw);
    };
    const views = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting) frame = requestAnimationFrame(draw);
    });
    views.observe(host.current);
    return () => {
      cancelAnimationFrame(frame);
      views.disconnect();
    };
  }, []);

  const down = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    turn.current.drag = { x: event.clientX, y: event.clientY };
    turn.current.touched = true;
  };
  const move = (event) => {
    const state = turn.current;
    if (!state.drag) return;
    state.toY += (event.clientX - state.drag.x) * 0.55;
    state.toX = Math.max(-35, Math.min(35, state.toX - (event.clientY - state.drag.y) * 0.3));
    state.drag = { x: event.clientX, y: event.clientY };
    sides();
  };
  const up = () => {
    turn.current.drag = null;
  };
  const key = (event) => {
    const step = { ArrowRight: 30, ArrowLeft: -30 }[event.key];
    if (!step) return;
    event.preventDefault();
    turn.current.touched = true;
    turn.current.toY += step;
    sides();
  };
  const flip = () => {
    const state = turn.current;
    state.touched = true;
    const half = Math.round((state.toY + 24) / 180) + 1;
    state.toY = half * 180 - 24;
    state.toX = 6;
    sides();
  };

  return (
    <div ref={host} className={`box-stage relative overflow-hidden bg-[#0c0c0d] text-white ${className}`} style={{ "--tone": tone, "--spine-text": tone === "#e0242b" ? "#fff" : "#111" }}>
      <div className="box-ring" aria-hidden="true" />
      <div
        role="group"
        tabIndex={0}
        aria-label={`${product.name} in 3D. Use the left and right arrow keys to turn it.`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
        className="absolute inset-0 flex cursor-grab touch-pan-y select-none items-center justify-center pt-6 active:cursor-grabbing sm:pb-10 sm:pt-0"
      >
        <div ref={box} className="box">
          <div className="box-face box-front"><img src={photo || photoOf(product)} data-photo={product._id} alt={product.name} draggable={false} /></div>
          <div className="box-face box-back">
            <p className="text-[15px] opacity-80">{shortCategory(product.category)}</p>
            <p className="display text-2xl">{product.name}</p>
            <p className="mt-auto text-2xl font-bold">{rupees(product.salePrice)}</p>
            <p className="text-[15px]">{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</p>
          </div>
          <div className="box-face box-side box-left"><span>{product.name}</span></div>
          <div className="box-face box-side box-right"><span>{product.name}</span></div>
          <div className="box-face box-top" />
          <div className="box-face box-bottom" />
        </div>
      </div>
      <button type="button" onClick={flip} className="absolute bottom-4 right-4 flex h-11 items-center gap-2 rounded-full border border-white/45 bg-black/40 px-5 font-semibold hover:bg-white hover:text-[var(--ink)]">
        <FiRepeat />{back ? "See front" : "See back"}
      </button>
    </div>
  );
}
