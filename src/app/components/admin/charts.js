"use client";
import { useEffect, useRef, useState } from "react";
import { FiArrowDown, FiArrowUp } from "react-icons/fi";
import { change, ticks } from "@/app/lib/analytics";
import { rupees } from "@/app/lib/format";

const compact = (value) => (value >= 10000 ? new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value) : Math.round(value).toLocaleString("en-US"));
export function Card({ title, note, action, children, className = "" }) {
  return (
    <section className={`bg-white min-w-0 rounded-2xl p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">{title}</h3>
          {note && <p className="text-[15px] text-[var(--ink-soft)]">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export const Empty = ({ children }) => <p className="rounded-md bg-[var(--surface-2)] px-4 py-8 text-center text-[var(--ink-soft)]">{children}</p>;

export function Tile({ label, value, now, before, compare, none = "No sales" }) {
  const delta = before === undefined || before === null ? undefined : change(now, before);
  return (
    <div className="bg-white min-w-0 rounded-2xl p-5">
      <p className="text-[15px] text-[var(--ink-soft)]">{label}</p>
      <p className="mt-1 truncate text-2xl font-bold sm:text-[1.75rem]">{value}</p>
      {delta !== undefined && (
        <p className="mt-1 flex flex-wrap items-center gap-1 text-[15px]">
          {delta === null ? <span className="text-[var(--ink-soft)]">{none} in the {compare} before</span> : (
            <>
              <span className={`flex items-center gap-1 font-semibold ${delta > 0 ? "text-[#0a7a3f]" : delta < 0 ? "text-[var(--sale)]" : ""}`}>
                {delta > 0 && <FiArrowUp aria-hidden="true" />}{delta < 0 && <FiArrowDown aria-hidden="true" />}{delta > 0 ? "+" : ""}{delta}%
              </span>
              <span className="text-[var(--ink-soft)]">vs the {compare} before</span>
            </>
          )}
        </p>
      )}
    </div>
  );
}

// A line over time. show writes a value, more adds a second line to the note at the pointer.
export function Trend({ data, metric, name, show, more, whole = false }) {
  const host = useRef(null);
  const [width, setWidth] = useState(640);
  const [at, setAt] = useState(null);
  const height = 260;
  const left = 52, right = 14, top = 14, bottom = 30;

  useEffect(() => {
    const sizes = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    sizes.observe(host.current);
    return () => sizes.disconnect();
  }, []);
  useEffect(() => setAt(null), [data]);

  const lines = ticks(Math.max(...data.map((item) => item[metric]), 0), whole);
  const high = lines.at(-1);
  const x = (index) => (data.length === 1 ? (left + width - right) / 2 : left + (index / (data.length - 1)) * (width - left - right));
  const y = (value) => top + (1 - value / high) * (height - top - bottom);
  const path = data.map((item, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(item[metric]).toFixed(1)}`).join("");
  const every = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor((width - left) / 74))));
  const point = at === null ? null : data[at];

  const move = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left - left) / (width - left - right);
    setAt(Math.max(0, Math.min(data.length - 1, Math.round(share * (data.length - 1)))));
  };
  const key = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setAt((current) => Math.max(0, Math.min(data.length - 1, (current ?? (step > 0 ? -1 : data.length)) + step)));
  };

  return (
    <div ref={host} className="relative">
      <svg
        width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" tabIndex={0}
        aria-label={`${name} over time. Use the left and right arrow keys to read each value.`}
        onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)}
        className="block max-w-full touch-pan-y"
      >
        {lines.map((value) => (
          <g key={value}>
            <line x1={left} x2={width - right} y1={y(value)} y2={y(value)} stroke="#e6e6e3" />
            <text x={left - 8} y={y(value) + 4} textAnchor="end" fontSize="12" fill="#5c5c5c">{compact(value)}</text>
          </g>
        ))}
        {data.map((item, index) => index % every === 0 && (
          <text key={item.label} x={x(index)} y={height - 8} textAnchor={index === 0 && data.length > 1 ? "start" : x(index) > width - 40 ? "end" : "middle"} fontSize="12" fill="#5c5c5c">{item.short}</text>
        ))}
        {data.length > 1 && <path d={`${path}L${x(data.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill="#111" opacity="0.08" />}
        <path d={path} fill="none" stroke="#111" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {point && <line x1={x(at)} x2={x(at)} y1={top} y2={height - bottom} stroke="#8a8a86" />}
        {(point || data.length === 1) && <circle cx={x(at ?? 0)} cy={y((point || data[0])[metric])} r="5" fill="#111" stroke="#fff" strokeWidth="2" />}
      </svg>
      {point && (
        <div role="status" className="pointer-events-none absolute top-0 z-[1] whitespace-nowrap rounded-md bg-[var(--ink)] px-3 py-2 text-white shadow-lg" style={x(at) > width / 2 ? { right: width - x(at) + 12 } : { left: x(at) + 12 }}>
          <p className="font-bold">{show(point[metric])}</p>
          <p className="text-[14px] text-white/85">{point.label}</p>
          <p className="text-[14px] text-white/85">{more(point)}</p>
        </div>
      )}
    </div>
  );
}

export function Bars({ rows, value = (row) => row.value, show = rupees, note, limit = 6 }) {
  const [all, setAll] = useState(false);
  const high = Math.max(...rows.map(value), 1);
  const list = all ? rows : rows.slice(0, limit);
  return (
    <>
      <ul className="flex flex-col gap-4">
        {list.map((row) => (
          <li key={row.key ?? row.name} title={note?.(row)}>
            <div className="flex items-baseline justify-between gap-4 text-[15px]">
              <span className="min-w-0 truncate">{row.name}</span>
              <span className="shrink-0 font-semibold">{show(value(row))}</span>
            </div>
            {/* The bar stays true to size: a tiny value draws a tiny bar. */}
            <div className="mt-1.5 h-2.5"><div className="h-full rounded-r bg-[var(--ink)]" style={{ width: `${(value(row) / high) * 100}%`, minWidth: value(row) ? 2 : 0 }} /></div>
            {note && <p className="mt-1 text-[14px] text-[var(--ink-soft)]">{note(row)}</p>}
          </li>
        ))}
      </ul>
      {rows.length > limit && <button type="button" onClick={() => setAll(!all)} className="mt-4 h-10 font-semibold underline underline-offset-4">{all ? "Show fewer" : `Show all ${rows.length}`}</button>}
    </>
  );
}
