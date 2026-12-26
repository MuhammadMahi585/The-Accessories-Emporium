"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FiGrid } from "react-icons/fi";
import { LOGIN, photoOf, productHref, rupees, shopHref, shortCategory, thumb } from "@/app/lib/format";
import { menuView } from "@/app/lib/menu";
import { shopList } from "@/app/lib/shopList";
import { STORE } from "@/app/lib/store";
import CategoryIcon from "./CategoryIcon";

const ORDERS = "/components/customerComponents/order";

// Categories on the left; the one you point at, or tap, opens on the right with its brands and products.
// Phones get small icon tiles instead, so the page stays in view. globals.css decides which one shows.
export default function CategoryMenu({ signedIn, onClose }) {
  const [groups, setGroups] = useState(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState("");
  const touched = useRef(false);
  const wait = useRef(0);

  useEffect(() => {
    shopList().then((products) => setGroups(menuView(products))).catch(() => setFailed(true));
    return () => clearTimeout(wait.current);
  }, []);

  // A short wait, so crossing other categories on the way to the products doesn't switch the panel.
  const point = (event, name) => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(wait.current);
    wait.current = setTimeout(() => setOpen(name), 90);
  };
  // With a finger the first tap opens the category. The next one goes to its page.
  const choose = (event, name) => {
    clearTimeout(wait.current);
    if (touched.current && name !== open) {
      event.preventDefault();
      setOpen(name);
    } else onClose();
  };

  const shown = groups?.find((group) => group.name === open) || groups?.[0];
  const label = shown?.name ? shortCategory(shown.name) : "All products";
  const inShown = (more = {}) => shopHref({ ...(shown.name ? { category: shown.name } : {}), ...more });
  const foot = "flex min-h-11 items-center px-2.5 leading-tight text-white/85 hover:text-[var(--sun)] sm:px-6";
  const plain = "rounded-b-3xl bg-white p-8 text-lg";

  return (
    <>
      <div aria-hidden="true" onClick={onClose} className="absolute inset-x-0 top-full h-dvh bg-black/35 sm:bg-black/60" />
      <div className="section-shell absolute inset-x-0 top-full mx-auto text-[#111] max-sm:!w-full">
        {failed && <p role="alert" className={plain}>The categories didn't load. Close the menu and open it again.</p>}
        {!failed && !groups && <p role="status" className={plain}>Loading categories</p>}
        {groups && !groups.length && <p className={plain}>New products are on their way.</p>}
        {shown && (
          <div className="category-tiles rounded-b-3xl bg-[#1b1b1e] px-3 pb-3 pt-1 text-white shadow-2xl">
            <nav aria-label="All categories">
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(66px,1fr))] gap-1">
                {groups.map((group) => (
                  <li key={group.name}>
                    <Link href={shopHref(group.name ? { category: group.name } : {})} onClick={onClose} className="flex h-full flex-col items-center gap-1 rounded-2xl px-0.5 py-1.5 text-center text-[13px] font-semibold leading-tight active:bg-white/15">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--sun)] text-[#111]"><CategoryIcon name={group.name} className="text-[1.4rem]" /></span>
                      {group.name ? shortCategory(group.name) : "All products"}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="More" className="no-scrollbar mt-1 flex gap-1.5 overflow-x-auto border-t border-white/20 pt-2.5 text-[15px] font-semibold">
              {[["On sale", shopHref({ sale: "1" })], ["Track order", signedIn ? ORDERS : `${LOGIN}?next=${ORDERS}`], ["Saved", "/components/customerComponents/wishlist"], ["Help", "/help"]].map(([name, href]) => <Link key={name} href={href} onClick={onClose} className="flex h-11 shrink-0 grow items-center justify-center rounded-full bg-white/12 px-3.5">{name}</Link>)}
            </nav>
          </div>
        )}
        {shown && (
          <div className="category-menu flex overflow-hidden rounded-b-3xl bg-[#f4f3ee] shadow-2xl">
            <div className="flex w-[34%] shrink-0 flex-col overflow-y-auto overscroll-contain bg-[#1b1b1e] py-3 text-white sm:w-[270px] sm:p-3 lg:w-[300px]">
              <nav aria-label="All categories">
                <ul>
                  {groups.map((group) => {
                    const active = group === shown;
                    return (
                      <li key={group.name}>
                        <Link
                          href={shopHref(group.name ? { category: group.name } : {})} aria-controls="category-panel" aria-current={active ? "true" : undefined}
                          onPointerDown={(event) => { touched.current = event.pointerType !== "mouse"; }} onPointerEnter={(event) => point(event, group.name)} onPointerLeave={() => clearTimeout(wait.current)}
                          onFocus={(event) => event.target.matches(":focus-visible") && setOpen(group.name)} onKeyDown={() => { touched.current = false; }} onClick={(event) => choose(event, group.name)}
                          className={`flex min-h-14 items-center gap-3 px-2.5 py-2 font-semibold leading-tight sm:rounded-2xl sm:px-3 ${active ? "bg-[var(--sun)] text-[#111]" : "hover:bg-white/10"}`}
                        >
                          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1 text-[#111] max-sm:hidden">{group.name ? <img src={thumb(photoOf(group.products[0]), 128)} alt="" className="max-h-full max-w-full object-contain" /> : <FiGrid className="text-xl" />}</span>
                          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{group.name ? shortCategory(group.name) : "All products"}</span>
                          <span className={`text-[15px] max-sm:hidden ${active ? "" : "text-white/70"}`}>{group.count}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
              <nav aria-label="More" className="mt-auto pt-3">
                <div className="border-t border-white/20 pt-2 text-[15px]">
                  <Link href={shopHref({ sale: "1" })} onClick={onClose} className={foot}>On sale</Link>
                  <Link href={signedIn ? ORDERS : `${LOGIN}?next=${ORDERS}`} onClick={onClose} className={foot}>Track an order</Link>
                  <Link href="/components/customerComponents/wishlist" onClick={onClose} className={foot}>Saved products</Link>
                  <Link href="/help" onClick={onClose} className={foot}>Help and contact</Link>
                  <a href={`tel:${STORE.phoneLink}`} className={foot}>Call {STORE.phone}</a>
                </div>
              </nav>
            </div>

            <div id="category-panel" key={shown.name} className="min-w-0 flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-6 lg:p-8">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <h2 className="display text-2xl sm:text-3xl">{label}</h2>
                <Link href={inShown()} onClick={onClose} className="flex h-11 items-center rounded-full bg-[#111] px-5 font-semibold text-white hover:bg-[var(--sale)]">See all {shown.count}</Link>
              </div>
              {shown.brands.length > 0 && (
                <ul aria-label={`Brands in ${label}`} className="mt-4 flex flex-wrap gap-2">
                  {shown.brands.slice(0, 10).map((brand) => <li key={brand.name}><Link href={inShown({ brand: brand.name })} onClick={onClose} className="flex min-h-11 items-center rounded-full bg-white px-4 font-semibold hover:bg-[var(--sun)] sm:px-5">{brand.name}</Link></li>)}
                </ul>
              )}
              <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
                {shown.products.slice(0, 6).map((item, index) => (
                  <li key={item._id} className={`min-w-0 ${index > 4 ? "xl:hidden" : ""}`}>
                    <Link href={productHref(item)} onClick={onClose} className="group flex h-full flex-col rounded-2xl bg-white p-2.5 hover:shadow-lg sm:p-4">
                      <span className="relative flex aspect-square items-center justify-center overflow-hidden">
                        <img src={thumb(photoOf(item), 256)} alt="" className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105" />
                        {item.offPercent > 0 && <span className="absolute left-0 top-0 rounded-full bg-[var(--sale)] px-2.5 py-0.5 text-sm font-bold text-white">{item.offPercent}% off</span>}
                      </span>
                      <span className="mt-3 line-clamp-2 text-[15px] leading-snug [overflow-wrap:anywhere]">{item.name}</span>
                      <strong className={`mt-auto whitespace-nowrap pt-1.5 text-[15px] sm:text-lg ${item.offPercent ? "text-[var(--sale)]" : ""}`}>{rupees(item.salePrice)}</strong>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
