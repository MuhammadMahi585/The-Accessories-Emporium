"use client";
import { useState } from "react";
import { FiDownload, FiPlus, FiUpload } from "react-icons/fi";
import { photoOf, rupees, shortCategory, thumb } from "@/app/lib/format";
import ExcelProducts, { downloadList } from "./ExcelProducts";
import ProductEditor from "./ProductEditor";
import ReadyProducts, { countReady } from "./ReadyProducts";
import { AllVideos } from "./VideoMaker";

const FILTERS = [
  ["all", "All", () => true],
  ["low", "Running low", (item) => item.stock > 0 && item.stock <= 3],
  ["out", "Sold out", (item) => item.stock <= 0],
  ["sale", "On sale", (item) => item.offPercent > 0],
  ["photos", "Under 3 photos", (item) => new Set([item.displayImage, ...(item.images || [])].filter(Boolean)).size < 3],
  ["novideo", "No video", (item) => !item.videoUrl],
];

export default function ProductsPanel({ products, reload, startAdding }) {
  const [open, setOpen] = useState(startAdding ? "new" : null);
  const [filter, setFilter] = useState("all");
  const [category, setCategory] = useState("");
  const [term, setTerm] = useState("");
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const [excel, setExcel] = useState(false);
  if (!products) return <p role="status" className="rounded-2xl bg-white p-8">Loading products</p>;
  if (excel) return <ExcelProducts products={products} onDone={reload} onClose={() => setExcel(false)} />;
  if (ready) return <ReadyProducts products={products} onDone={reload} onClose={() => setReady(false)} />;

  const categories = [...new Set(products.map((item) => item.category))].sort();
  const words = term.toLowerCase().split(/\s+/).filter(Boolean);
  const found = products.filter((item) => (!category || item.category === category) && words.every((word) => `${item.name} ${item.category}`.toLowerCase().includes(word)));
  const shown = found.filter(FILTERS.find(([id]) => id === filter)[2]).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const editing = open && open !== "new" ? products.find((item) => item._id === open) : null;

  const saved = (text, keepOpen) => {
    if (!keepOpen) setOpen(null);
    if (text) setMessage(text);
    reload();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <input type="search" aria-label="Search products" placeholder="Search products" value={term} onChange={(event) => setTerm(event.target.value)} className="h-12 min-w-0 flex-1 basis-56 rounded-full border border-[#8a8a86] bg-white px-5" />
        <select aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)} className="h-12 min-w-0 max-w-full rounded-full border border-[#8a8a86] bg-white px-4 max-sm:flex-1">
          <option value="">All categories</option>
          {categories.map((name) => <option key={name} value={name}>{shortCategory(name)}</option>)}
        </select>
        <button type="button" onClick={() => { setMessage(""); setOpen("new"); }} className="flex h-12 items-center justify-center gap-2 rounded-full bg-[var(--sun)] px-6 font-bold hover:bg-[var(--ink)] hover:text-white max-sm:w-full"><FiPlus className="text-xl" />Add a product</button>
        {countReady(products) > 0 && <button type="button" onClick={() => { setMessage(""); setReady(true); }} className="h-12 rounded-full border border-[var(--ink)] bg-white px-6 font-semibold hover:bg-[var(--ink)] hover:text-white max-sm:w-full">Ready to add ({countReady(products)})</button>}
        <button type="button" onClick={() => { setMessage(""); setExcel(true); }} className="flex h-12 items-center justify-center gap-2 rounded-full border border-[var(--ink)] bg-white px-6 font-semibold hover:bg-[var(--ink)] hover:text-white max-sm:w-full"><FiUpload />Add from Excel</button>
        <button type="button" disabled={!products.length} onClick={() => downloadList(products).catch(() => setMessage("The list didn't download. Please try again."))} className="flex h-12 items-center justify-center gap-2 rounded-full border border-[var(--ink)] bg-white px-6 font-semibold hover:bg-[var(--ink)] hover:text-white disabled:opacity-50 max-sm:w-full"><FiDownload />Download Excel</button>
      </div>
      <div role="group" aria-label="Show products" className="no-scrollbar flex max-w-full self-start overflow-x-auto rounded-full bg-white p-1">
        {FILTERS.map(([id, name, test]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={`h-10 shrink-0 rounded-full px-4 font-semibold ${filter === id ? "bg-[var(--ink)] text-white" : "hover:bg-[var(--surface-2)]"}`}>{name} {found.filter(test).length}</button>)}
      </div>
      {message && <p role="status" className="rounded-2xl bg-[#d9f2e2] px-5 py-4 font-semibold">{message}</p>}
      <AllVideos products={products} onDone={reload} />

      {!shown.length ? <p className="rounded-2xl bg-white px-6 py-16 text-center text-xl font-bold">{products.length ? "No products match." : "Your shop is empty. Add your first product."}</p> : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,230px),1fr))] gap-4">
          {shown.map((item) => (
            <li key={item._id}>
              <button type="button" onClick={() => { setMessage(""); setOpen(item._id); }} className="group flex h-full w-full gap-4 rounded-2xl bg-white p-4 text-left ring-[var(--ink)] transition-shadow hover:ring-2 min-[540px]:flex-col">
                <span className="flex h-24 w-24 shrink-0 items-center justify-center min-[540px]:h-40 min-[540px]:w-full"><img src={thumb(photoOf(item))} alt="" loading="lazy" className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105" /></span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold leading-snug [overflow-wrap:anywhere]">{item.name}</span>
                  <span className="text-[15px] text-[var(--ink-soft)]">{shortCategory(item.category)}</span>
                  <span className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2"><strong className="text-lg">{rupees(item.salePrice)}</strong>{item.offPercent > 0 && <span className="font-semibold text-[var(--sale)]">{item.offPercent}% off</span>}</span>
                  <span className={item.stock > 3 ? "text-[15px]" : "text-[15px] font-semibold text-[var(--sale)]"}>{item.stock > 0 ? `${item.stock} in stock` : "Sold out"}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {(open === "new" || editing) && <ProductEditor key={open} product={editing} categories={categories} onClose={() => setOpen(null)} onSaved={saved} />}
    </div>
  );
}
