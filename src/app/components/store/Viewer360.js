"use client";
import { useEffect, useRef, useState } from "react";
import { FiRotateCw } from "react-icons/fi";

// Turns through photos taken around a product. Works with mouse, touch and arrow keys.
export default function Viewer360({ frames, name, id }) {
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [playing, setPlaying] = useState(false);
  const drag = useRef(null);
  const count = frames.length;
  const ready = loaded >= count;
  const wrap = (value) => ((value % count) + count) % count;

  useEffect(() => {
    let live = true;
    setLoaded(0);
    setIndex(0);
    const images = frames.map((src) => {
      const image = new Image();
      image.onload = image.onerror = () => live && setLoaded((value) => value + 1);
      image.src = src;
      return image;
    });
    return () => {
      live = false;
      images.forEach((image) => { image.onload = image.onerror = null; });
    };
  }, [frames]);

  // One turn on arrival shows that the photo moves.
  useEffect(() => {
    if (ready && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(true);
  }, [ready]);

  useEffect(() => {
    if (!playing) return;
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      setIndex((value) => (value + 1) % count);
      if (step >= count) setPlaying(false);
    }, Math.max(50, 2800 / count));
    return () => clearInterval(timer);
  }, [playing, count]);

  const down = (event) => {
    setPlaying(false);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, index, width: event.currentTarget.clientWidth };
  };
  const move = (event) => {
    if (!drag.current) return;
    const { x, index: from, width } = drag.current;
    setIndex(wrap(from - Math.round(((event.clientX - x) / width) * count)));
  };
  const up = () => {
    drag.current = null;
  };
  const key = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setPlaying(false);
    setIndex(wrap(index + step));
  };

  return (
    <div className="relative h-full w-full">
      <div
        role="slider"
        tabIndex={0}
        aria-label={`Turn ${name}`}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round((index / count) * 360)}
        aria-valuetext={`${Math.round((index / count) * 360)} degrees`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
        className="flex h-full w-full cursor-grab touch-pan-y select-none items-center justify-center p-6 active:cursor-grabbing"
      >
        <img src={frames[index]} alt="" data-photo={id} draggable={false} className="max-h-full max-w-full object-contain" />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
        {ready ? (
          <button type="button" onClick={() => setPlaying(!playing)} className="pointer-events-auto flex h-11 items-center gap-2 rounded-full bg-[var(--ink)] px-5 font-semibold text-white">
            <FiRotateCw />{playing ? "Stop" : "Drag to turn, or play"}
          </button>
        ) : (
          <span className="rounded-full bg-white px-4 py-2">Loading 360° view, {Math.round((loaded / count) * 100)}%</span>
        )}
      </div>
    </div>
  );
}
