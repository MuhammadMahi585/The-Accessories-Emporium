"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import axios from "axios";
import { FiSearch } from "react-icons/fi";
import { photoOf, productHref, rupees, shopHref, shortCategory, thumb } from "@/app/lib/format";
import { complete, ideas, searchProducts, suggestions } from "@/app/lib/search";
import { shopList } from "@/app/lib/shopList";

let popularList = null;
const loadPopular = () => {
  popularList ||= axios.get("/api/searches").then(({ data }) => data.searches || []).catch(() => {
    popularList = null;
    return [];
  });
  return popularList;
};
// Only counts towards the popular searches. The search itself never waits for it.
const count = (term) => axios.post("/api/searches", { term }).catch(() => {});

// Search that finishes the word, forgives spelling mistakes and shows matching products while typing.
export default function HeaderSearch({ className = "" }) {
  const router = useRouter();
  const pathname = usePathname();
  const [term, setTerm] = useState("");
  const [products, setProducts] = useState([]);
  const [popular, setPopular] = useState([]);
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const input = useRef(null);

  useEffect(() => setOpen(false), [pathname]);

  const typed = term.trim();
  const { items: found, fixed, mentioned } = useMemo(() => searchProducts(term, products), [term, products]);
  const rest = useMemo(() => (open ? complete(term, products) : ""), [open, term, products]);
  const next = useMemo(() => suggestions(term, products), [term, products]);
  const starters = useMemo(() => {
    const liked = popular.filter((name) => searchProducts(name, products).items.length);
    return [["Popular searches", liked], ["Try", ideas(products).filter((idea) => !liked.includes(idea.toLowerCase())).slice(0, 6)]].filter(([, list]) => list.length);
  }, [popular, products]);
  const show = open && products.length > 0 && (typed ? true : starters.length > 0);

  const search = (text) => {
    setTerm(text);
    setOpen(false);
    input.current?.blur();
    if (text) count(text);
    router.push(text ? shopHref({ q: text }) : shopHref());
  };
  const accept = () => {
    setTerm(term + rest);
    setOpen(true);
  };
  const key = (event) => {
    if (event.key === "Escape") setOpen(false);
    const typing = event.target === input.current && !event.nativeEvent.isComposing;
    const atEnd = typing && input.current.selectionStart === term.length && input.current.selectionEnd === term.length;
    if (rest && atEnd && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && ["Tab", "ArrowRight"].includes(event.key)) {
      event.preventDefault();
      accept();
      return;
    }
    if (!show || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const stops = [...box.current.querySelectorAll("input, [data-result]")];
    const place = stops.indexOf(document.activeElement) + (event.key === "ArrowDown" ? 1 : -1);
    stops[Math.max(0, Math.min(stops.length - 1, place))].focus();
  };

  return (
    <div ref={box} onKeyDown={key} onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)} className={`relative ${className}`}>
      <form onSubmit={(event) => { event.preventDefault(); search(typed); }} role="search" className="flex h-12 items-center rounded-full bg-white text-[#111] focus-within:outline-3 focus-within:outline-[var(--sun)]">
        <div className="relative h-full min-w-0 flex-1">
          {/* The grey ending sits behind the box, right after the typed letters. */}
          {rest && <span aria-hidden="true" data-ending className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre pl-5 text-base"><span className="invisible">{term}</span><span className="text-[#767676]">{rest}</span></span>}
          <input
            ref={input} type="search" aria-label="Search products" aria-autocomplete="both" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} maxLength={100} value={term} placeholder="Search products"
            onFocus={() => { setOpen(true); shopList().then(setProducts).catch(() => {}); loadPopular().then(setPopular); }}
            onChange={(event) => { setTerm(event.target.value); setOpen(true); }}
            className="relative h-full w-full rounded-full bg-transparent pl-5 text-base !outline-none"
          />
        </div>
        <button type="submit" aria-label="Search" className="m-1 flex h-10 w-12 items-center justify-center rounded-full bg-[var(--sun)] text-lg hover:bg-[#111] hover:text-white"><FiSearch /></button>
      </form>
      {show && (
        // Safari doesn't focus a tapped link, so focus stays in the search box and the list stays open for the tap.
        <div onMouseDown={(event) => event.preventDefault()} className="absolute inset-x-0 top-14 z-10 max-h-[calc(100dvh-9rem)] overflow-y-auto rounded-2xl bg-white p-2 text-[#111] shadow-2xl">
          {!typed && starters.map(([title, list]) => (
            <div key={title} className="p-2">
              <p className="mb-2 px-1 font-semibold">{title}</p>
              <ul className="flex flex-wrap gap-2">
                {list.map((name) => <li key={name}><button type="button" data-result onClick={() => search(name)} className="min-h-11 rounded-full bg-[#f3f3f1] px-4 text-left hover:bg-[var(--sun)] focus-visible:bg-[var(--sun)]">{name}</button></li>)}
              </ul>
            </div>
          ))}
          {typed && (
            <>
              {fixed && <p role="status" className="px-3 pb-1 pt-2">Showing results for <strong>{fixed}</strong></p>}
              {mentioned && <p role="status" className="px-3 pb-1 pt-2">No product is called “{typed}”. These mention it:</p>}
              {next.map((name) => <button key={name} type="button" data-result onClick={() => search(name)} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left hover:bg-[#f3f3f1] focus-visible:bg-[#f3f3f1]"><FiSearch aria-hidden="true" className="shrink-0 text-[#5c5c5c]" />{name}</button>)}
              {found.slice(0, 5).map((item) => (
                <Link key={item._id} data-result href={productHref(item)} onClick={() => count(typed)} className="flex items-center gap-4 rounded-xl p-2 hover:bg-[#f3f3f1] focus-visible:bg-[#f3f3f1]">
                  <img src={thumb(photoOf(item))} alt="" className="h-14 w-14 shrink-0 object-contain" />
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{item.name}</span><span className="text-[15px] text-[#5c5c5c]">{shortCategory(item.category)}</span></span>
                  <strong className="shrink-0">{rupees(item.salePrice)}</strong>
                </Link>
              ))}
              {found.length ? <Link data-result href={shopHref({ q: typed })} onClick={() => { setOpen(false); count(typed); }} className="flex h-12 items-center justify-center rounded-xl font-semibold underline underline-offset-4 hover:bg-[#f3f3f1]">See {found.length === 1 ? "the result" : `all ${found.length} results`}</Link> : <p role="status" className="px-3 py-4">Nothing found for “{typed}”. Try the brand or model.</p>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
