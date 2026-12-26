"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import { isLive } from "@/app/lib/pricing";
import { offerLabel, rupees, shortCategory } from "@/app/lib/format";

const blank = { title: "", description: "", code: "", kind: "percent", value: "", scope: "all", category: "", products: [], minOrder: "", startsAt: "", endsAt: "", active: true, showOnHome: true };

// <input type="datetime-local"> needs local time without a zone.
export function toLocalInput(value) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
export const fromLocalInput = (value) => (value ? new Date(value).toISOString() : null);

const status = (offer) => {
  if (!offer.active) return "Paused";
  if (isLive(offer)) return "Live";
  return offer.startsAt && new Date(offer.startsAt) > new Date() ? "Scheduled" : "Ended";
};

export default function OffersPanel() {
  const [offers, setOffers] = useState(null);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(blank);
  const [needsCode, setNeedsCode] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const load = () => axios.get("/api/offers", { params: { all: 1 } }).then(({ data }) => setOffers(data.offers)).catch(() => setError("Offers didn't load. Refresh the page to try again."));

  useEffect(() => {
    load();
    axios.get("/api/products").then(({ data }) => setProducts(data.data)).catch(() => {});
  }, []);

  const set = (changes) => setForm((current) => ({ ...current, ...changes }));
  const reset = () => {
    setForm(blank);
    setNeedsCode(false);
    setError("");
  };
  const edit = (offer) => {
    setForm({ ...blank, ...offer, startsAt: toLocalInput(offer.startsAt), endsAt: toLocalInput(offer.endsAt) });
    setNeedsCode(Boolean(offer.code));
    setError("");
    document.getElementById("offer-form")?.scrollIntoView({ block: "start" });
  };

  const send = (offer) => (offer._id ? axios.put("/api/offers", { ...offer, id: offer._id }) : axios.post("/api/offers", offer));
  const act = async (work) => {
    setSaving(true);
    setError("");
    try {
      await work();
      await load();
      return true;
    } catch (problem) {
      setError(problem.response?.data?.error || "That didn't save. Please try again.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (needsCode && !form.code.trim()) return setError("Enter the coupon code.");
    const offer = { ...form, code: needsCode ? form.code : "", kind: needsCode ? form.kind : "percent", startsAt: fromLocalInput(form.startsAt), endsAt: fromLocalInput(form.endsAt) };
    if (await act(() => send(offer))) reset();
  };
  const remove = async (offer) => {
    if (deleting !== offer._id) return setDeleting(offer._id);
    setDeleting(null);
    if (await act(() => axios.delete("/api/offers", { data: { id: offer._id } })) && form._id === offer._id) reset();
  };

  const categories = [...new Set(products.map((item) => item.category))].sort();
  const input = "h-11 w-full rounded-md border border-[#8a8a86] bg-white px-3 text-base";
  const label = "flex flex-col gap-1.5 text-[15px] font-medium";
  const button = "h-10 rounded-md border border-[var(--ink)] px-4 text-[15px] font-semibold disabled:opacity-60";

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1fr_1.1fr]">
      <form id="offer-form" onSubmit={submit} className="bg-white flex scroll-mt-6 flex-col gap-5 rounded-2xl p-6">
        <h2 className="text-2xl font-bold">{form._id ? "Edit offer" : "New offer"}</h2>
        <label className={label}>Title
          <input required maxLength={80} value={form.title} onChange={(event) => set({ title: event.target.value })} placeholder="Eid headset sale" className={input} />
        </label>
        <label className={label}>Short description (optional)
          <input maxLength={200} value={form.description} onChange={(event) => set({ description: event.target.value })} className={input} />
        </label>

        <fieldset>
          <legend className="mb-1.5 text-[15px] font-medium">How customers get it</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {[[false, "Applied automatically"], [true, "With a coupon code"]].map(([value, text]) => (
              <label key={text} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-md py-2 border-2 px-4 ${needsCode === value ? "border-[var(--ink)]" : "border-[var(--line)]"}`}>
                <input type="radio" name="offer-type" checked={needsCode === value} onChange={() => setNeedsCode(value)} className="h-5 w-5 accent-[var(--ink)]" />{text}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          {needsCode && (
            <>
              <label className={label}>Code
                <input required maxLength={24} value={form.code} onChange={(event) => set({ code: event.target.value.toUpperCase() })} placeholder="EID10" className={input} />
              </label>
              <label className={label}>Discount type
                <select value={form.kind} onChange={(event) => set({ kind: event.target.value })} className={input}><option value="percent">Percent off</option><option value="amount">Rupees off</option></select>
              </label>
            </>
          )}
          <label className={label}>{needsCode && form.kind === "amount" ? "Rupees off" : "Percent off"}
            <input required type="number" min="1" max={needsCode && form.kind === "amount" ? undefined : 90} value={form.value} onChange={(event) => set({ value: event.target.value })} className={input} />
          </label>
          {needsCode && (
            <label className={label}>Minimum order in Rs. (optional)
              <input type="number" min="0" value={form.minOrder} onChange={(event) => set({ minOrder: event.target.value })} className={input} />
            </label>
          )}
          <label className={label}>Applies to
            <select value={form.scope} onChange={(event) => set({ scope: event.target.value })} className={input}><option value="all">Everything</option><option value="category">One category</option><option value="products">Chosen products</option></select>
          </label>
          {form.scope === "category" && (
            <label className={label}>Category
              <select required value={form.category} onChange={(event) => set({ category: event.target.value })} className={input}>
                <option value="">Choose one</option>
                {categories.map((name) => <option key={name} value={name}>{shortCategory(name)}</option>)}
              </select>
            </label>
          )}
        </div>
        {form.scope === "products" && (
          <fieldset className="max-h-56 overflow-y-auto rounded-md border border-[#8a8a86] p-3">
            <legend className="px-1 text-[15px] font-medium">Products ({form.products.length} chosen)</legend>
            {products.map((product) => (
              <label key={product._id} className="flex min-h-10 items-center gap-3">
                <input type="checkbox" checked={form.products.includes(product._id)} onChange={(event) => set({ products: event.target.checked ? [...form.products, product._id] : form.products.filter((id) => id !== product._id) })} className="h-5 w-5 shrink-0 accent-[var(--ink)]" />
                <span className="min-w-0 flex-1">{product.name}</span><span>{rupees(product.price)}</span>
              </label>
            ))}
          </fieldset>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>Starts (optional)
            <input type="datetime-local" value={form.startsAt} onChange={(event) => set({ startsAt: event.target.value })} className={input} />
          </label>
          <label className={label}>Ends (optional)
            <input type="datetime-local" value={form.endsAt} onChange={(event) => set({ endsAt: event.target.value })} className={input} />
          </label>
        </div>
        <label className="flex items-center gap-3"><input type="checkbox" checked={form.showOnHome} onChange={(event) => set({ showOnHome: event.target.checked })} className="h-5 w-5 accent-[var(--ink)]" />Show on the home page</label>
        {error && <p role="alert" className="font-semibold text-[var(--sale)]">{error}</p>}
        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="brand-button h-12 rounded-md px-7 font-semibold disabled:opacity-60">{saving ? "Saving" : form._id ? "Save offer" : "Create offer"}</button>
          {form._id && <button type="button" onClick={reset} className="h-12 px-4 font-semibold underline">Cancel</button>}
        </div>
      </form>

      <div className="bg-white rounded-2xl p-6">
        <h2 className="text-2xl font-bold">Your offers</h2>
        <p className="mt-1 text-[var(--ink-soft)]">If an item has several discounts, customers get the biggest one. Codes don't apply to items already on sale.</p>
        {offers && !offers.length && <p className="mt-8">No offers yet. Create one and it appears on your home page.</p>}
        <ul className="mt-4">
          {(offers || []).map((offer) => (
            <li key={offer._id} className="border-t border-[var(--line)] py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="text-lg font-bold">{offer.title}</h3>
                <span className={`font-semibold ${status(offer) === "Live" ? "text-[#1d6b34]" : "text-[var(--ink-soft)]"}`}>{status(offer)}</span>
              </div>
              <p className="mt-1">
                {offerLabel(offer)}, {offer.scope === "category" ? shortCategory(offer.category) : offer.scope === "products" ? `${offer.products.length} products` : "everything"}
                {offer.code && `, code ${offer.code}`}{offer.minOrder > 0 && `, orders from ${rupees(offer.minOrder)}`}
              </p>
              {offer.endsAt && <p className="text-[15px] text-[var(--ink-soft)]">Ends {new Date(offer.endsAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => edit(offer)} className={button}>Edit</button>
                <button type="button" disabled={saving} onClick={() => act(() => send({ ...offer, active: !offer.active }))} className={button}>{offer.active ? "Pause" : "Resume"}</button>
                <button type="button" disabled={saving} onClick={() => remove(offer)} onBlur={() => setDeleting(null)} className={`${button} ${deleting === offer._id ? "border-[var(--sale)] bg-[var(--sale)] text-white" : ""}`}>{deleting === offer._id ? "Delete for good?" : "Delete"}</button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
