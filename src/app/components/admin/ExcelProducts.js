"use client";
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { FiDownload, FiSearch, FiUpload } from "react-icons/fi";
import { CATEGORIES } from "@/app/lib/categories";
import { fitFile } from "@/app/lib/fitFile";
import { rupees, thumb, photoOf } from "@/app/lib/format";
import { blankSheet, listSheet, readSheetRows } from "@/app/lib/productSheet";

const outline = "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[var(--ink)] bg-white px-6 font-semibold hover:bg-[var(--ink)] hover:text-white disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-[var(--ink)] max-sm:w-full";
const messageOf = (problem) => problem.response?.data?.message || "Please try again.";
const count = (number, one, many) => `${number} ${number === 1 ? one : many}`;

async function save({ data, options }, name) {
  const { default: write } = await import("write-excel-file/universal-single-thread");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(await write(data, options).toBlob());
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export const downloadList = (products) => save(listSheet(products), `products-${new Date().toLocaleDateString("en-CA")}.xlsx`);

export default function ExcelProducts({ products, onDone, onClose }) {
  const [plan, setPlan] = useState(null);
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState([]);
  const [state, setState] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [searchOff, setSearchOff] = useState("");
  // A new file or leaving the page stops the photo search of the last one.
  const turn = useRef(0);
  useEffect(() => () => { turn.current += 1; }, []);

  const waiting = Boolean(state) || rows.length > 0 || plan?.changed.length > 0;
  useEffect(() => {
    if (!waiting) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [waiting]);

  const set = (line, change) => setRows((current) => current.map((row) => (row.line === line ? { ...row, ...(typeof change === "function" ? change(row) : change) } : row)));

  // False when no more searches should be tried.
  const findPhotos = async (row, words) => {
    set(row.line, { looking: true, error: "" });
    try {
      const { data } = await axios.get("/api/photos", { params: { q: words } });
      const best = data.photos.find((photo) => photo.match);
      set(row.line, { looking: false, options: data.photos.slice(0, 10), chosen: best ? [best.url] : [], auto: Boolean(best), error: data.photos.length ? "" : "No photos were found. Change the search words or upload a photo." });
      return true;
    } catch (problem) {
      const off = [501, 502, 429, 401].includes(problem.response?.status);
      set(row.line, { looking: false, error: off ? "" : `The photo search didn't work. ${messageOf(problem)}` });
      if (off) setSearchOff(messageOf(problem));
      return !off;
    }
  };

  const open = async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    const mine = (turn.current += 1);
    setError("");
    setResult(null);
    setSearchOff("");
    setPlan(null);
    setRows([]);
    if (!/\.xlsx$/i.test(file.name)) return setError("Choose an Excel file that ends in .xlsx. In Excel, use Save As and pick Excel Workbook.");
    if (file.size > 5 * 1024 * 1024) return setError("Choose a file under 5 MB.");
    let read;
    try {
      const { readSheet } = await import("read-excel-file/universal-single-thread");
      read = await readSheet(file).catch(() => { throw new Error("That file could not be opened. Save it again in Excel as an Excel Workbook, then try again."); });
      read = readSheetRows(read, products);
    } catch (problem) {
      return setError(problem.message);
    }
    if (turn.current !== mine) return;
    const added = read.added.map((row) => ({ ...row, words: row.name, options: row.photos.map((url) => ({ url, preview: url, site: "", title: row.name })), chosen: row.photos, use: true }));
    setPlan(read);
    setFileName(file.name);
    setRows(added);
    const queue = added.filter((row) => !row.photos.length);
    let going = true;
    // Three at a time keeps a long list quick without flooding the search service.
    await Promise.all([0, 1, 2].map(async () => {
      while (going && queue.length && turn.current === mine) if (!(await findPhotos(queue[0], queue.shift().name))) going = false;
    }));
  };

  const upload = async (row, event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    set(row.line, { looking: true, error: "" });
    try {
      const form = new FormData();
      form.append("file", await fitFile(file));
      const { data } = await axios.post("/api/upload", form);
      set(row.line, (now) => ({ looking: false, auto: false, options: [{ url: data.url, preview: data.url, site: "Your photo", title: row.name, stored: true }, ...now.options], chosen: [data.url] }));
    } catch (problem) {
      set(row.line, { looking: false, error: problem.response ? messageOf(problem) : problem.message });
    }
  };
  const toggle = (row, url) => set(row.line, (now) => ({ auto: false, error: "", chosen: now.chosen.includes(url) ? now.chosen.filter((item) => item !== url) : [...now.chosen, url].slice(-4) }));

  const wanted = rows.filter((row) => row.use);
  const ready = wanted.filter((row) => row.chosen.length && !row.looking);
  const without = wanted.filter((row) => !row.chosen.length && !row.looking);
  const looking = rows.filter((row) => row.looking).length;
  const changes = plan?.changed || [];

  // Copies the photos into the shop's storage. If the site picked the photo and it fails, the next match is tried.
  const savePhotos = async (row) => {
    const saved = [];
    let problem;
    const links = [...row.chosen, ...(row.auto ? row.options.filter((photo) => photo.match && !row.chosen.includes(photo.url)).slice(0, 3).map((photo) => photo.url) : [])];
    for (const url of links) {
      if (row.auto && saved.length) break;
      if (row.options.find((photo) => photo.url === url)?.stored) { saved.push(url); continue; }
      try {
        saved.push((await axios.post("/api/photos", { url })).data.url);
      } catch (failed) {
        problem = failed;
      }
    }
    if (!saved.length) throw problem;
    return saved;
  };

  const apply = async () => {
    if (state) return;
    setError("");
    setResult(null);
    let updated = 0;
    let added = 0;
    let failed = 0;
    if (changes.length) {
      setState("Saving prices and quantities.");
      try {
        updated = (await axios.put("/api/products/bulk", { changes: changes.map(({ product, change }) => ({ id: product._id, ...change })) })).data.updated;
        setPlan((now) => ({ ...now, changed: [] }));
      } catch (problem) {
        setState("");
        return setError(`The prices and quantities were not saved. ${messageOf(problem)}`);
      }
    }
    for (const [index, row] of ready.entries()) {
      setState(`Adding ${index + 1} of ${ready.length}: ${row.name}. Keep this page open.`);
      try {
        const images = await savePhotos(row);
        await axios.post("/api/products", { name: row.name, category: row.category.trim() || "Other", description: row.description, features: row.features, price: row.price, stock: row.stock, images, displayImage: images[0] });
        added += 1;
        setRows((now) => now.filter((item) => item.line !== row.line));
      } catch (problem) {
        failed += 1;
        set(row.line, { error: `Not added. ${messageOf(problem)}` });
      }
    }
    setState("");
    setResult({ added, updated, failed });
    onDone();
  };

  const button = [ready.length && `Add ${count(ready.length, "product", "products")}`, changes.length && `${ready.length ? "update" : "Update"} ${changes.length}`].filter(Boolean).join(" and ");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="display text-3xl">Add products from Excel</h2>
          <p className="mt-1 text-[var(--ink-soft)]">Your sheet needs a heading row with Product name, Price and Quantity. New products get a photo from the web. Products already in the shop get the new price and quantity. You check everything before it is saved.</p>
        </div>
        <button type="button" disabled={Boolean(state)} onClick={onClose} className={outline}>Back to products</button>
      </div>

      <div className="flex flex-wrap gap-3 rounded-2xl bg-white p-5">
        <label className={`inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--sun)] px-6 font-bold focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 hover:bg-[var(--ink)] hover:text-white max-sm:w-full ${state ? "pointer-events-none opacity-50" : ""}`}>
          <FiUpload />{plan ? "Choose another file" : "Choose your Excel file"}
          <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={Boolean(state)} onChange={open} className="sr-only" />
        </label>
        <button type="button" onClick={() => save(blankSheet(), "new-products.xlsx")} className={outline}><FiDownload />Empty sheet to fill in</button>
        <button type="button" onClick={() => downloadList(products)} className={outline}><FiDownload />Your products now</button>
      </div>

      {error && <p role="alert" className="rounded-2xl bg-[#fde8e8] px-5 py-4 font-semibold text-[var(--sale)]">{error}</p>}
      {result && <p role="status" className="rounded-2xl bg-[#d9f2e2] px-5 py-4 font-semibold">{[result.added && `${count(result.added, "product was", "products were")} added.`, result.updated && `${count(result.updated, "product was", "products were")} updated.`, result.failed && `${count(result.failed, "product was", "products were")} not added. The reason is shown below.`].filter(Boolean).join(" ") || "Nothing was changed."}</p>}
      {searchOff && <p role="alert" className="rounded-2xl bg-[#fff4cc] px-5 py-4"><strong>Photos were not found automatically.</strong> {searchOff} You can upload a photo for each product below.</p>}

      {plan && !result && <p role="status" className="font-semibold">{fileName}: {rows.length} new, {changes.length} to update, {plan.same} already the same{plan.problems.length ? `, ${plan.problems.length} with a problem` : ""}.{looking ? " Looking for photos." : ""}</p>}

      {plan?.problems.length > 0 && (
        <section className="rounded-2xl bg-white p-5">
          <h3 className="text-xl font-bold">Rows to fix</h3>
          <p className="text-[var(--ink-soft)]">These are left out. Correct them in Excel, then choose the file again.</p>
          <ul className="mt-3 flex flex-col gap-2">{plan.problems.map((item) => <li key={item.line} className="[overflow-wrap:anywhere]"><strong>Row {item.line}{item.name ? `, ${item.name}` : ""}:</strong> {item.message}</li>)}</ul>
        </section>
      )}

      {changes.length > 0 && (
        <section className="rounded-2xl bg-white p-5">
          <h3 className="text-xl font-bold">Products to update</h3>
          <p className="text-[var(--ink-soft)]">The price is the full price, before any discount.</p>
          <ul className="mt-3 divide-y divide-[var(--line)]">
            {changes.map(({ product, change }) => (
              <li key={product._id} className="flex flex-wrap items-center gap-x-6 gap-y-1 py-3">
                <img src={thumb(photoOf(product), 128)} alt="" loading="lazy" className="h-12 w-12 object-contain" />
                <span className="min-w-0 flex-1 basis-48 font-semibold [overflow-wrap:anywhere]">{product.name}</span>
                {change.price !== undefined && <span>Price {rupees(product.price)} to <strong>{rupees(change.price)}</strong></span>}
                {change.stock !== undefined && <span>Quantity {product.stock} to <strong>{change.stock}</strong></span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {rows.length > 0 && (
        <section>
          <h3 className="text-xl font-bold">New products</h3>
          <p className="max-w-2xl text-[var(--ink-soft)]">Check that each photo shows the right model. Use photos from the maker, or ones you are allowed to use.</p>
          <datalist id="sheet-categories">{[...new Set([...products.map((item) => item.category), ...CATEGORIES])].map((name) => <option key={name} value={name} />)}</datalist>
          <ul className="mt-3 flex flex-col gap-4">
            {rows.map((row) => (
              <li key={row.line} className="rounded-2xl bg-white p-5">
                <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
                  <div className="min-w-0 flex-1 basis-60">
                    <label className="flex min-h-11 items-center gap-3 font-semibold leading-snug [overflow-wrap:anywhere]"><input type="checkbox" checked={row.use} disabled={Boolean(state)} onChange={(event) => set(row.line, { use: event.target.checked })} className="h-5 w-5 shrink-0 accent-[var(--ink)]" />{row.name}</label>
                    <p>{rupees(row.price)}, {row.stock} in stock</p>
                  </div>
                  <label className="flex w-full flex-col gap-1.5 font-semibold sm:w-64">Category<input list="sheet-categories" maxLength={60} value={row.category} disabled={Boolean(state)} onChange={(event) => set(row.line, { category: event.target.value })} className="h-12 w-full rounded-xl border border-[#8a8a86] bg-white px-4 text-base font-normal" /></label>
                </div>
                {row.use && (
                  <>
                    <p role="status" className={`mt-3 ${!row.looking && !row.chosen.length ? "font-semibold text-[var(--sale)]" : ""}`}>{row.looking ? "Looking for photos." : row.chosen.length ? `${count(row.chosen.length, "photo", "photos")} chosen. Press a photo to add or remove it.` : row.options.length ? "None of these is surely the right model. Choose one." : "This product still needs a photo."}</p>
                    {row.options.length > 0 && (
                      <div className="mt-2 flex gap-2 overflow-x-auto p-1">
                        {row.options.map((photo, index) => (
                          <button key={photo.url} type="button" aria-pressed={row.chosen.includes(photo.url)} aria-label={`Photo ${index + 1}${photo.site ? ` from ${photo.site}` : ""}`} title={photo.title} disabled={Boolean(state)} onClick={() => toggle(row, photo.url)} className={`w-28 shrink-0 rounded-xl border-2 bg-white p-1.5 ${row.chosen.includes(photo.url) ? "border-[var(--ink)]" : "border-[var(--line)]"}`}>
                            <img src={photo.preview} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-24 w-full object-contain" />
                            <span className="mt-1 block truncate text-sm">{row.chosen.includes(photo.url) ? "Chosen" : photo.site || "Choose"}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {row.error && <p role="alert" className="mt-2 font-semibold text-[var(--sale)]">{row.error}</p>}
                    <div className="mt-3 flex flex-wrap gap-3">
                      <form onSubmit={(event) => { event.preventDefault(); if (row.words.trim().length >= 3 && !row.looking) findPhotos(row, row.words.trim()); }} className="flex min-w-0 flex-1 basis-64 gap-2">
                        <input aria-label={`Photo search words for ${row.name}`} value={row.words} maxLength={120} disabled={Boolean(state)} onChange={(event) => set(row.line, { words: event.target.value })} className="h-11 min-w-0 flex-1 rounded-full border border-[#8a8a86] bg-white px-4 text-base" />
                        <button type="submit" disabled={Boolean(state) || row.looking} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-[var(--ink)] px-4 font-semibold disabled:opacity-50"><FiSearch />Search</button>
                      </form>
                      <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-[var(--ink)] px-4 font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-offset-2"><FiUpload />Upload a photo<input type="file" accept="image/jpeg,image/png,image/webp" disabled={Boolean(state) || row.looking} onChange={(event) => upload(row, event)} className="sr-only" /></label>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {(rows.length > 0 || changes.length > 0) && (
        <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-4 rounded-t-2xl border-t border-[var(--line)] bg-white p-4 shadow-[0_-8px_24px_rgb(0_0_0/0.08)]">
          <p role="status" className="min-w-0 flex-1 basis-56 font-semibold">{state || (looking ? `Looking for photos for ${count(looking, "product", "products")}.` : without.length ? `${count(without.length, "product needs", "products need")} a photo first and will wait here.` : "Everything is ready.")}</p>
          <button type="button" disabled={Boolean(state) || looking > 0 || !button} onClick={apply} className="h-12 rounded-full bg-[var(--sun)] px-8 font-bold hover:bg-[var(--ink)] hover:text-white disabled:bg-[var(--surface-2)] disabled:text-[var(--ink-soft)] max-sm:w-full">{state ? "Saving" : button || "Add to the shop"}</button>
        </div>
      )}
    </div>
  );
}
