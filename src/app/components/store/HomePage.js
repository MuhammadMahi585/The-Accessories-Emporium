"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { useStore } from "@/app/context/StoreContext";
import { offerLabel, rupees, SHOP, shopHref, shortCategory, thumb } from "@/app/lib/format";
import { dealsEnd, homeView } from "@/app/lib/home";
import Countdown from "./Countdown";
import HomeBanner from "./HomeBanner";
import Shelf from "./Shelf";
import ShelfCard from "./ShelfCard";

const GRID = 15;

function Voucher({ offer }) {
  const { notify } = useStore();
  const copy = () => navigator.clipboard.writeText(offer.code).then(() => notify(`${offer.code} copied. Paste it in your cart.`), () => notify(`Your code is ${offer.code}`));
  const button = "flex h-12 shrink-0 items-center rounded-full bg-[var(--ink)] px-6 font-semibold text-white hover:bg-[var(--sale)]";
  return (
    <li className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-4 rounded-2xl bg-[var(--sun)] p-6 sm:p-7">
      <p className="display text-4xl sm:text-5xl">{offerLabel(offer)}</p>
      <div className="min-w-0 flex-1 basis-52">
        <p className="text-lg font-bold leading-snug">{offer.title}</p>
        <p>{offer.scope === "category" ? shortCategory(offer.category) : offer.scope === "products" ? "On selected products" : "On all products"}{offer.minOrder > 0 && `, for orders from ${rupees(offer.minOrder)}`}</p>
        <Countdown endsAt={offer.endsAt} className="block font-semibold" />
      </div>
      {offer.code
        ? <button type="button" onClick={copy} className={button}>Copy code {offer.code}</button>
        : <Link href={shopHref(offer.scope === "category" ? { category: offer.category } : { sale: "1" })} className={button}>Shop now</Link>}
    </li>
  );
}

export default function HomePage({ initial = null, initialOffers = [] }) {
  const { recent } = useStore();
  const [products, setProducts] = useState(initial);
  const [offers, setOffers] = useState(initialOffers);
  const [failed, setFailed] = useState(false);
  const [kind, setKind] = useState("");

  // The server normally sends the products with the page. This is the second try.
  useEffect(() => {
    if (initial) return;
    axios.get("/api/products").then(({ data }) => setProducts(data.data)).catch(() => setFailed(true));
    axios.get("/api/offers").then(({ data }) => setOffers(data.offers || [])).catch(() => {});
  }, [initial]);

  const { categories, deals, fresh, seen, mixed } = useMemo(() => homeView(products, recent), [products, recent]);
  // The first three categories are beside the banner.
  const more = categories.slice(3, 15);
  const perRow = more.length > 6 ? Math.ceil(more.length / 2) : more.length;
  const chosen = kind ? mixed.filter((item) => item.category === kind) : mixed;
  const chip = (active) => `h-11 shrink-0 whitespace-nowrap rounded-full px-5 font-semibold ${active ? "bg-[var(--ink)] text-white" : "bg-[var(--surface-2)] hover:bg-[var(--line)]"}`;

  return (
    <>
      <HomeBanner offer={offers[0]} categories={categories} products={mixed} />

      <div className="section-shell flex flex-col gap-14 py-10 sm:gap-20 sm:py-14">
        {failed && <p role="alert" className="text-lg">The products didn't load. Refresh the page to try again.</p>}
        {products && !products.length && <p className="rounded-2xl bg-[var(--surface-2)] px-6 py-16 text-center text-xl font-bold">New products are on their way. Call us and ask what we have in the shop.</p>}

        {more.length > 0 && (
          <nav aria-label="More categories">
            {/* The tiles stretch, so a row is always full whether there is one more category or twelve. */}
            <ul className="flex flex-wrap gap-4 sm:gap-5">
              {more.map((group) => (
                <li key={group.name} className="min-w-0 flex-1" style={{ flexBasis: `max(9.5rem, calc((100% - ${(perRow - 1) * 20}px) / ${perRow} - 1px))` }}>
                  <Link href={shopHref({ category: group.name })} className={`group flex h-full flex-col gap-4 rounded-3xl bg-[var(--surface-2)] p-4 hover:bg-[#e9e9e5] ${more.length < 4 ? "sm:flex-row-reverse sm:items-center sm:justify-between sm:pl-6" : ""}`}>
                    <span className={`flex h-28 items-center justify-center rounded-2xl bg-white p-2 ${more.length < 4 ? "sm:w-32 sm:shrink-0" : ""}`}><img src={thumb(group.photo, 256)} alt="" loading="lazy" className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105" /></span>
                    <span className="min-w-0"><strong className="block text-xl leading-tight [overflow-wrap:anywhere]">{shortCategory(group.name)}</strong>{Number.isFinite(group.from) && <span className="mt-1 block">From {rupees(group.from)}</span>}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {offers.length > 1 && <ul aria-label="More offers" className={`grid gap-4 sm:gap-6 ${offers.length > 2 ? "lg:grid-cols-2" : ""}`}>{offers.slice(1, 5).map((offer) => <Voucher key={offer._id} offer={offer} />)}</ul>}
        {deals.length > 3 && <Shelf title="Deals" note={<Countdown endsAt={dealsEnd(deals)} className="font-semibold text-[var(--sale)]" />} link={{ href: shopHref({ sale: "1" }), label: "See all deals" }} products={deals} />}
        {fresh.length > 0 && <Shelf title="New arrivals" link={{ href: shopHref({ sort: "newest" }), label: "See all" }} products={fresh} />}

        {mixed.length > 0 && (
          <section>
            <h2 className="display text-3xl sm:text-4xl">All products</h2>
            {categories.length > 1 && (
              <div role="group" aria-label="Show" className="no-scrollbar mt-5 flex gap-2 overflow-x-auto">
                {[["", "Everything"], ...categories.map((group) => [group.name, shortCategory(group.name)])].map(([name, label]) => <button key={name} type="button" aria-pressed={kind === name} onClick={() => setKind(name)} className={chip(kind === name)}>{label}</button>)}
              </div>
            )}
            <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4 2xl:grid-cols-5">
              {/* 12 fill every row at 2, 3 and 4 across; the last 3 complete the fifth column on wide screens. */}
              {chosen.slice(0, GRID).map((item, index) => <li key={item._id} className={`min-w-0 ${index > 11 ? "max-2xl:hidden" : ""}`}><ShelfCard product={item} /></li>)}
            </ul>
            {chosen.length > 12 && <Link href={kind ? shopHref({ category: kind }) : SHOP} className="brand-button mx-auto mt-12 flex h-13 w-fit items-center rounded-full px-9 text-lg font-semibold">See all {chosen.length}</Link>}
          </section>
        )}
        {seen.length > 0 && <Shelf title="You looked at" products={seen} />}
      </div>
    </>
  );
}
