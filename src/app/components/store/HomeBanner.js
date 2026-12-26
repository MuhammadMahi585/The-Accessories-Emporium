"use client";
import Link from "next/link";
import { useStore } from "@/app/context/StoreContext";
import { offerLabel, photoOf, productHref, rupees, SHOP, shopHref, shortCategory, thumb } from "@/app/lib/format";
import { STORE } from "@/app/lib/store";
import Countdown from "./Countdown";

const lowest = (items) => Math.min(...items.filter((item) => item.stock > 0).map((item) => item.salePrice));

// The running offer, or the shop itself, beside the three biggest categories. Every photo is a product on sale here.
export default function HomeBanner({ offer, categories, products }) {
  const { notify } = useStore();
  const inOffer = products.filter((item) => item.stock > 0 && (offer?.scope !== "category" || item.category === offer.category) && (offer?.scope !== "products" || item.offPercent > 0));
  const shown = (inOffer.length ? inOffer : products).slice(0, 3);
  const from = lowest(products);
  const copy = () => navigator.clipboard.writeText(offer.code).then(() => notify(`${offer.code} copied. Paste it in your cart.`), () => notify(`Your code is ${offer.code}`));
  const offerHref = shopHref(offer?.scope === "category" ? { category: offer.category } : offer?.code ? {} : { sale: "1" });
  const button = "inline-flex h-13 items-center rounded-full px-7 text-lg font-bold";

  return (
    <section aria-label="Featured" className="section-shell grid gap-4 pt-4 sm:gap-5 sm:pt-6 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]">
      <div className="grid overflow-hidden rounded-3xl bg-[#111] text-white md:min-h-[420px] md:grid-cols-[1.05fr_1fr] xl:min-h-[500px]">
        <div className="flex flex-col items-start justify-center p-6 sm:p-10 xl:p-14">
          {/* Without an offer the size follows the column, so a long word never breaks in two. */}
          <div className="w-full [container-type:inline-size]"><h1 className={offer ? "text-lg font-semibold" : "display text-[clamp(1.5rem,11cqi,4rem)]"}>Computer accessories in {STORE.city}</h1></div>
          {offer ? (
            <>
              <p className="display mt-3 text-6xl text-[var(--sun)] sm:text-7xl md:text-6xl xl:text-8xl">{offerLabel(offer)}</p>
              <p className="mt-4 text-xl font-semibold">{offer.title}</p>
              <p className="mt-1 text-lg text-white/85">{offer.scope === "category" ? `On ${shortCategory(offer.category)}` : offer.scope === "products" ? "On selected products" : "On all products"}{offer.minOrder > 0 && `, for orders from ${rupees(offer.minOrder)}`}</p>
              <Countdown endsAt={offer.endsAt} className="mt-1 block text-lg font-semibold" />
            </>
          ) : Number.isFinite(from) && <p className="mt-4 text-xl">From {rupees(from)}. Cash on delivery available.</p>}
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={offer ? offerHref : SHOP} className={`${button} bg-[var(--sun)] text-[#111] hover:bg-white`}>Shop now</Link>
            {offer?.code && <button type="button" onClick={copy} className={`${button} border-2 border-white/70 hover:bg-white hover:text-[#111]`}>Copy code {offer.code}</button>}
          </div>
        </div>
        {shown.length > 0 && (
          <ul className={`grid gap-3 p-4 pt-0 sm:gap-4 sm:p-6 md:py-6 md:pl-0 ${shown.length === 3 ? "grid-cols-3 md:grid-cols-2 md:grid-rows-2" : shown.length === 2 ? "grid-cols-2" : ""}`}>
            {shown.map((item, index) => (
              <li key={item._id} className={`min-h-0 min-w-0 ${shown.length === 3 && !index ? "md:row-span-2" : ""}`}>
                <Link href={productHref(item)} aria-label={`${item.name}, ${rupees(item.salePrice)}`} className="group relative flex h-full min-h-32 flex-col items-center justify-center overflow-hidden rounded-2xl bg-white p-3 text-[#111] sm:p-5">
                  <img src={thumb(photoOf(item), index ? 384 : 640)} alt="" fetchPriority={index ? "auto" : "high"} className="h-20 w-full object-contain transition-transform duration-300 group-hover:scale-105 sm:h-28 md:absolute md:inset-x-4 md:bottom-12 md:top-4 md:h-[calc(100%-4rem)] md:w-[calc(100%-2rem)]" />
                  <strong className="mt-2 text-center text-[15px] sm:text-lg md:absolute md:bottom-3 md:mt-0">{rupees(item.salePrice)}</strong>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {categories.length > 0 && (
        <nav aria-label="Categories">
          <ul className="grid h-full gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-1">
            {categories.slice(0, 3).map((group) => (
              <li key={group.name} className="min-w-0">
                <Link href={shopHref({ category: group.name })} className="group flex h-full items-center gap-4 overflow-hidden rounded-3xl bg-[var(--surface-2)] p-4 pl-6 hover:bg-[#e9e9e5] sm:max-lg:flex-col sm:max-lg:items-start sm:max-lg:p-6">
                  <span className="min-w-0 flex-1"><strong className="block text-xl leading-tight [overflow-wrap:anywhere] xl:text-2xl">{shortCategory(group.name)}</strong>{Number.isFinite(lowest(group.items)) && <span className="mt-1 block">From {rupees(lowest(group.items))}</span>}</span>
                  <span className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-2 sm:max-lg:h-32 sm:max-lg:w-full lg:h-28 lg:w-28 xl:h-32 xl:w-32"><img src={thumb(group.photo)} alt="" className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </section>
  );
}
