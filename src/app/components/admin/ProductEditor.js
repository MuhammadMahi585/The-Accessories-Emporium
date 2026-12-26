"use client";
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { FiX } from "react-icons/fi";
import { CATEGORIES } from "@/app/lib/categories";
import { FALLBACK_IMAGE, thumb } from "@/app/lib/format";
import { fitFile } from "@/app/lib/fitFile";
import ProductBox from "../store/ProductBox";
import { fromLocalInput, toLocalInput } from "./OffersPanel";
import DetailsFinder from "./DetailsFinder";
import PhotoFinder from "./PhotoFinder";
import SpinUploader from "./SpinUploader";
import { createVideo, VideoButton } from "./VideoMaker";

const field = "h-12 w-full rounded-xl border border-[#8a8a86] bg-white px-4 text-base font-normal";
const label = "flex min-w-0 flex-col gap-1.5 font-semibold";
const photosOf = (product) => [...new Set([product?.displayImage, ...(product?.images || [])].filter(Boolean))];

// One window for adding and editing. The 3D box beside the form is what customers will see.
export default function ProductEditor({ product, categories, onClose, onSaved }) {
  const dialog = useRef(null);
  const [form, setForm] = useState(() => ({
    name: product?.name || "",
    category: product?.category || "",
    price: product?.price ?? "",
    stock: product?.stock ?? "",
    description: product?.description || "",
    features: (product?.features || []).join("\n"),
    discountPercent: product?.discountPercent || "",
    discountEndsAt: toLocalInput(product?.discountEndsAt),
    photos: photosOf(product),
    spinImages: product?.spinImages || [],
  }));
  const [start] = useState(form);
  const [typing, setTyping] = useState(false);
  const [withVideo, setWithVideo] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [asking, setAsking] = useState("");
  const [lookup, setLookup] = useState({});
  const looked = useRef("");
  const changed = JSON.stringify(form) !== JSON.stringify(start);
  const set = (changes) => setForm((current) => ({ ...current, ...changes }));
  const bind = (name) => ({ value: form[name], onChange: (event) => set({ [name]: event.target.value }) });
  const addPhoto = (url) => setForm((current) => ({ ...current, photos: [...new Set([...current.photos, url])].slice(0, 12) }));

  useEffect(() => {
    const element = dialog.current;
    if (!element.open) element.showModal();
    return () => element.close();
  }, []);

  // Looks the product up online. By itself it only fills empty boxes; the button replaces what is there.
  const findDetails = async (replace) => {
    const name = form.name.trim();
    looked.current = name;
    setLookup({ busy: true });
    try {
      const { data } = await axios.post("/api/products/details", { name });
      setForm((current) => ({ ...current, description: replace || !current.description.trim() ? data.description : current.description, features: replace || !current.features.trim() ? data.features.join("\n") : current.features }));
      setLookup({ sources: data.sources });
    } catch (problem) {
      setLookup({ error: problem.response?.data?.message || "The lookup didn't work. Please try again." });
    }
  };
  const nameDone = () => {
    const name = form.name.trim();
    if (product || lookup.busy || name === looked.current || name.length < 8 || !name.includes(" ") || form.description.trim() || form.features.trim()) return;
    findDetails(false);
  };

  const leave = () => (busy ? null : changed && asking !== "close" ? setAsking("close") : onClose());

  const upload = async (event) => {
    const files = [...event.target.files];
    event.target.value = "";
    setError("");
    try {
      for (const [index, file] of files.entries()) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose JPG, PNG or WebP photos.");
        setBusy(`Uploading ${index + 1} of ${files.length}`);
        const body = new FormData();
        body.append("file", await fitFile(file));
        addPhoto((await axios.post("/api/upload", body)).data.url);
      }
    } catch (problem) {
      setError(problem.response?.data?.message || problem.message || "The photo did not upload. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const save = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!form.photos.length && (!product || start.photos.length)) return setError("Add at least one photo.");
    setError("");
    setBusy("Saving");
    // Only what was changed is sent, so an old product with a gap can still get a new price.
    const values = {
      name: form.name, category: form.category, price: form.price, stock: form.stock, description: form.description, features: form.features.split("\n").map((item) => item.trim()).filter(Boolean), spinImages: form.spinImages,
      ...(form.photos.join() !== start.photos.join() || !product ? { displayImage: form.photos[0], images: form.photos } : {}),
    };
    const body = Object.fromEntries(Object.entries(values).filter(([key]) => !product || !(key in start) || JSON.stringify(form[key]) !== JSON.stringify(start[key])));
    if (!product || form.discountPercent !== start.discountPercent || form.discountEndsAt !== start.discountEndsAt) Object.assign(body, { discountPercent: form.discountPercent || 0, discountEndsAt: fromLocalInput(form.discountEndsAt) });
    try {
      if (product) await axios.put("/api/products/editProduct", { id: product._id, ...body });
      else {
        const { data } = await axios.post("/api/products", body);
        if (withVideo) {
          setBusy("Making the 3D video");
          const problem = await createVideo(data.data).then(() => "", (reason) => reason.response?.data?.message || reason.message);
          if (problem) return onSaved(`${form.name} is in the shop, but the 3D video was not made: ${problem}`);
        }
      }
      onSaved(product ? `${form.name} is saved.` : `${form.name} is in the shop.`);
    } catch (problem) {
      setError(problem.response?.data?.message || problem.response?.data?.error || "That didn't save. Please try again.");
    } finally {
      setBusy("");
    }
  };
  const remove = async () => {
    setBusy("Deleting");
    try {
      await axios.delete("/api/products", { data: { id: product._id } });
      onSaved(`${product.name} is deleted.`);
    } catch (problem) {
      setError(problem.response?.data?.message || "The product was not deleted. Please try again.");
      setBusy("");
      setAsking("");
    }
  };

  const percent = Math.min(90, Math.max(0, Number(form.discountPercent) || 0));
  const preview = { _id: product?._id || "new", name: form.name || "Product name", category: form.category, stock: Number(form.stock) || 0, salePrice: Math.round((Number(form.price) || 0) * (1 - percent / 100)) };

  return (
    <dialog ref={dialog} aria-label={product ? `Edit ${product.name}` : "Add a product"} onCancel={(event) => { event.preventDefault(); leave(); }} className="product-editor">
      <div className="grid min-h-full lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="bg-[#0c0c0d] lg:sticky lg:top-0 lg:h-[100dvh]">
          <ProductBox product={preview} photo={form.photos[0] || FALLBACK_IMAGE} className="h-72 lg:h-full" />
        </div>
        <form onSubmit={save} className="flex flex-col gap-6 p-5 sm:p-9">
          <div className="flex items-start justify-between gap-4">
            <h2 className="display text-3xl sm:text-4xl">{product ? "Edit product" : "Add a product"}</h2>
            <button type="button" aria-label="Close" onClick={leave} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] text-xl"><FiX /></button>
          </div>
          <label className={label}>Name<input required maxLength={160} {...bind("name")} onBlur={nameDone} placeholder="Brand, model and size" className={field} /></label>

          <div>
            <p className="font-semibold">Photos</p>
            <p className="text-[15px] text-[var(--ink-soft)]">Add 3 or 4 of your own: the front, the back, the product out of its box, and the plug or ports. The first one is the main photo. The second goes on the back of the 3D box.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {form.photos.map((url, index) => (
                <div key={url} className="w-28">
                  <img src={thumb(url)} alt={`Photo ${index + 1}`} className={`h-28 w-28 rounded-xl border-2 bg-white object-contain p-1 ${index ? "border-[var(--line)]" : "border-[var(--ink)]"}`} />
                  <div className="flex justify-between text-[15px] font-semibold">
                    {index ? <button type="button" onClick={() => set({ photos: [url, ...form.photos.filter((item) => item !== url)] })} className="h-10 underline underline-offset-2">Main</button> : <span className="flex h-10 items-center">Main</span>}
                    <button type="button" aria-label={`Remove photo ${index + 1}`} onClick={() => set({ photos: form.photos.filter((item) => item !== url) })} className="h-10 underline underline-offset-2">Remove</button>
                  </div>
                </div>
              ))}
              {form.photos.length < 12 && (
                <label className="flex h-28 w-28 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-[#8a8a86] p-2 text-center font-semibold focus-within:outline-3 focus-within:outline-[var(--ring)] hover:border-[var(--ink)]">
                  {busy.startsWith("Uploading") ? busy : "Upload photos"}
                  <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={Boolean(busy)} onChange={upload} className="sr-only" />
                </label>
              )}
            </div>
            <PhotoFinder name={form.name} onPick={addPhoto} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className={`${label} sm:col-span-2`}>Category
              <select required value={typing ? "+" : form.category} onChange={(event) => { setTyping(event.target.value === "+"); set({ category: event.target.value === "+" ? "" : event.target.value }); }} className={field}>
                <option value="">Choose one</option>
                {[...new Set([...categories, ...CATEGORIES])].map((name) => <option key={name} value={name}>{name}</option>)}
                <option value="+">Add a new category</option>
              </select>
            </label>
            {typing && <label className={`${label} sm:col-span-2`}>New category<input autoFocus required maxLength={60} {...bind("category")} className={field} /></label>}
            <label className={label}>Price in Rs.<input type="number" required min="0" step="any" inputMode="decimal" {...bind("price")} className={field} /></label>
            <label className={label}>How many in stock<input type="number" required min="0" step="1" inputMode="numeric" {...bind("stock")} className={field} /></label>
            <label className={label}>Discount in %<input type="number" min="0" max="90" inputMode="numeric" placeholder="None" {...bind("discountPercent")} className={field} /></label>
            <label className={label}>Discount ends<input type="datetime-local" {...bind("discountEndsAt")} className={field} /></label>
            <div className="sm:col-span-2"><DetailsFinder ready={form.name.trim().length >= 5} state={lookup} onFind={() => findDetails(true)} /></div>
            <label className={`${label} sm:col-span-2`}>Description<textarea required={!product} rows={5} maxLength={5000} {...bind("description")} placeholder="What it is, what it works with and what is in the box" className="w-full rounded-xl border border-[#8a8a86] bg-white p-4 text-base font-normal" /></label>
            <label className={`${label} sm:col-span-2`}>Features, one on each line<textarea rows={7} maxLength={2000} {...bind("features")} placeholder={"Storage: 64 GB\nPort: USB-C"} className="w-full rounded-xl border border-[#8a8a86] bg-white p-4 text-base font-normal" /></label>
          </div>

          {product ? <VideoButton product={{ ...product, name: form.name || product.name }} onDone={() => onSaved("", true)} /> : <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" checked={withVideo} onChange={(event) => setWithVideo(event.target.checked)} className="h-5 w-5 accent-[var(--ink)]" />Make a 3D video from the photo</label>}
          <SpinUploader value={form.spinImages} onChange={(spinImages) => set({ spinImages })} />

          <div className="sticky bottom-0 -mx-5 mt-auto border-t border-[var(--line)] bg-white px-5 py-4 sm:-mx-9 sm:px-9">
            {error && <p role="alert" className="mb-3 font-semibold text-[var(--sale)]">{error}</p>}
            {asking ? (
              <div className="flex flex-wrap items-center gap-3">
                <p className="mr-auto font-semibold">{asking === "close" ? "Close without saving?" : "Delete this product for good?"}</p>
                <button type="button" disabled={Boolean(busy)} onClick={asking === "close" ? onClose : remove} className="h-12 rounded-full bg-[var(--sale)] px-6 font-semibold text-white">{asking === "close" ? "Close" : busy || "Delete"}</button>
                <button type="button" onClick={() => setAsking("")} className="h-12 rounded-full border border-[var(--ink)] px-6 font-semibold">{asking === "close" ? "Keep editing" : "Keep it"}</button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={Boolean(busy) || (product && !changed)} className="h-12 rounded-full bg-[var(--sun)] px-8 font-bold hover:bg-[var(--ink)] hover:text-white disabled:bg-[var(--surface-2)] disabled:text-[var(--ink-soft)]">{busy || (product ? "Save changes" : "Add to the shop")}</button>
                {product && <button type="button" disabled={Boolean(busy)} onClick={() => setAsking("delete")} className="ml-auto h-12 px-2 font-semibold text-[var(--sale)] underline underline-offset-4">Delete product</button>}
              </div>
            )}
          </div>
        </form>
      </div>
    </dialog>
  );
}
