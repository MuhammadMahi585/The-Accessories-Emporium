"use client";
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { rupees, shortCategory } from "@/app/lib/format";
import { alreadySold, READY_PRODUCTS, suggestedPrice } from "@/app/lib/readyProducts";
import { createVideo } from "./VideoMaker";

const field = "h-12 w-full rounded-xl border border-[#8a8a86] bg-white px-4 text-base font-normal";
const waiting = (products) => READY_PRODUCTS.filter((item) => !alreadySold(item, products));
export const countReady = (products) => waiting(products).length;

// Copies the maker's photos into the shop's own storage, in order. One that fails is left out.
async function savePhotos(links) {
  const saved = [];
  let problem;
  for (const url of links) {
    // Makers' sites are sometimes slow, so each photo gets a second try.
    const save = () => axios.post("/api/photos", { url });
    try {
      saved.push((await save().catch(save)).data.url);
    } catch (error) {
      problem = error;
    }
  }
  if (!saved.length) throw problem;
  return saved;
}

export default function ReadyProducts({ products, onDone, onClose }) {
  const stage = useRef(null);
  const [values, setValues] = useState({});
  const [brand, setBrand] = useState("");
  const [withVideo, setWithVideo] = useState(true);
  const [state, setState] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  // Leaving halfway would lose the prices still waiting in the list.
  useEffect(() => {
    if (!state) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [state]);

  const list = waiting(products);
  const brands = [...new Set(list.map((item) => item.brand))];
  const shown = list.filter((item) => !brand || item.brand === brand);
  const typed = (item) => ({ price: suggestedPrice(item), ...values[item.name] });
  const filled = list.filter((item) => Number(typed(item).price) > 0 && typed(item).stock);
  const half = list.filter((item) => !filled.includes(item) && (typed(item).stock || values[item.name]?.price));
  const set = (item, change) => setValues((current) => ({ ...current, [item.name]: { ...current[item.name], ...change } }));

  const add = async (event) => {
    event.preventDefault();
    if (state) return;
    setResult(null);
    if (half.length) return setError(`Type both price and stock for ${half.map((item) => item.name).join(", ")}.`);
    if (!filled.length) return setError("Type how many you have of at least one product.");
    setError("");
    const failed = [];
    let added = 0;
    for (const [index, item] of filled.entries()) {
      const tell = (doing) => setState(`${index + 1} of ${filled.length}: ${item.name}. ${doing}`);
      try {
        tell("Saving the photos.");
        const images = await savePhotos(item.photos);
        const { data } = await axios.post("/api/products", { name: item.name, category: item.category, description: item.description, features: item.features, price: typed(item).price, stock: typed(item).stock, images, displayImage: images[0] });
        added += 1;
        if (images.length < item.photos.length) failed.push(`${item.name} was added with ${images.length} of ${item.photos.length} photos.`);
        if (withVideo) {
          tell("Making the 3D video. Keep this page open and in front.");
          await createVideo(data.data, { stage: stage.current }).catch(() => failed.push(`${item.name} was added, but its 3D video was not made. Use the video button on the Products page.`));
        }
        setValues(({ [item.name]: finished, ...rest }) => rest);
      } catch (problem) {
        failed.push(`${item.name} was not added. ${problem.response?.data?.message || "Please try again."}`);
      }
    }
    setState(null);
    setResult({ added, failed });
    onDone();
  };

  return (
    <form onSubmit={add} noValidate className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="display text-3xl">Ready to add</h2>
          <p className="mt-1 text-[var(--ink-soft)]">Photos, descriptions and features are filled in from each maker&apos;s website. The price is the usual price in Pakistan on 26 December 2026 plus 5%, and you can change it. Type how many you have of the ones you sell, then add them together.</p>
        </div>
        <button type="button" disabled={Boolean(state)} onClick={onClose} className="h-12 rounded-full border border-[var(--ink)] bg-white px-6 font-semibold disabled:opacity-50">Back to products</button>
      </div>

      {brands.length > 1 && (
        <div role="group" aria-label="Brand" className="no-scrollbar flex max-w-full self-start overflow-x-auto rounded-full bg-white p-1">
          {["", ...brands].map((name) => <button key={name} type="button" aria-pressed={brand === name} onClick={() => setBrand(name)} className={`h-10 shrink-0 rounded-full px-4 font-semibold ${brand === name ? "bg-[var(--ink)] text-white" : "hover:bg-[var(--surface-2)]"}`}>{name || "All"} {list.filter((item) => !name || item.brand === name).length}</button>)}
        </div>
      )}
      {result && (
        <div role="status" className="rounded-2xl bg-white px-5 py-4">
          <p className="font-semibold">{result.added} {result.added === 1 ? "product is" : "products are"} now in the shop.</p>
          {result.failed.length > 0 && <ul className="mt-1 list-disc pl-5 text-[var(--sale)]">{result.failed.map((line) => <li key={line}>{line}</li>)}</ul>}
        </div>
      )}
      {!list.length && <p className="rounded-2xl bg-white px-6 py-16 text-center text-xl font-bold">You have added every ready product.</p>}

      <ul className="flex flex-col gap-3">
        {shown.map((item) => (
          <li key={item.name} className="grid grid-cols-[88px_minmax(0,1fr)] items-start gap-4 rounded-2xl bg-white p-4 md:grid-cols-[112px_minmax(0,1fr)_140px_120px]">
            <img src={item.photos[0]} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-20 w-full object-contain md:h-24" />
            <div className="min-w-0">
              <p className="font-semibold leading-snug [overflow-wrap:anywhere]">{item.name}</p>
              <p className="text-[15px] text-[var(--ink-soft)]">{shortCategory(item.category)}, {item.photos.length} photos</p>
              <p className="text-[15px]">{item.market ? `Other shops: about ${rupees(item.market)}${item.fewPrices ? ". Few shops list it, so check this price." : ""}` : "No current price found. Type your own."}</p>
              <details className="mt-1">
                <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-4">Description and features</summary>
                <p className="mt-1">{item.description}</p>
                <ul className="mt-2 list-disc pl-5">{item.features.map((line) => <li key={line}>{line}</li>)}</ul>
                <a href={item.source} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4">See it on the maker&apos;s website</a>
              </details>
            </div>
            <div className="col-span-2 grid grid-cols-2 gap-3 md:contents">
              <label className="flex flex-col gap-1.5 font-semibold">Price in Rs.<input type="number" min="1" step="any" inputMode="decimal" disabled={Boolean(state)} aria-label={`Price of ${item.name}`} value={typed(item).price} onChange={(event) => set(item, { price: event.target.value })} className={field} /></label>
              <label className="flex flex-col gap-1.5 font-semibold">In stock<input type="number" min="0" step="1" inputMode="numeric" disabled={Boolean(state)} aria-label={`Stock of ${item.name}`} value={typed(item).stock || ""} onChange={(event) => set(item, { stock: event.target.value })} className={field} /></label>
            </div>
          </li>
        ))}
      </ul>

      {list.length > 0 && (
        <div className="sticky bottom-0 flex flex-wrap items-center gap-4 rounded-t-2xl border-t border-[var(--line)] bg-white p-4 shadow-[0_-8px_24px_rgb(0_0_0/0.08)]">
          <div ref={stage} className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#0c0c0d] ${state && withVideo ? "" : "hidden"}`} />
          <div className="min-w-0 flex-1 basis-56">
            {state ? <p role="status" className="font-semibold">{state}</p> : <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" checked={withVideo} onChange={(event) => setWithVideo(event.target.checked)} className="h-5 w-5 accent-[var(--ink)]" />Make a turning 3D video for each</label>}
            {error && <p role="alert" className="font-semibold text-[var(--sale)]">{error}</p>}
          </div>
          <button type="submit" disabled={Boolean(state)} className="h-12 rounded-full bg-[var(--sun)] px-8 font-bold hover:bg-[var(--ink)] hover:text-white disabled:bg-[var(--surface-2)] disabled:text-[var(--ink-soft)] max-sm:w-full">{state ? "Adding" : filled.length ? `Add ${filled.length} to the shop` : "Add to the shop"}</button>
        </div>
      )}
    </form>
  );
}
