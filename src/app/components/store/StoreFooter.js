import Link from "next/link";
import { DELIVERY_NOTE, DELIVERY_PAGE } from "@/app/lib/delivery";
import { LOGIN, SHOP, shopHref } from "@/app/lib/format";

export default function StoreFooter() {
  return (
    <footer id="visit" className="bg-[var(--ink)] text-white">
      <div className="section-shell grid gap-10 py-14 md:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <p className="display text-3xl sm:text-4xl">Satellite 6th Road, Rawalpindi</p>
          <p className="mt-5 text-lg leading-relaxed">
            <a href="tel:+923042454893" className="hover:underline">0304 2454893</a>
          </p>
          <p className="mt-4 max-w-md">Cash on delivery available. {DELIVERY_NOTE}</p>
          <p className="mt-4 flex gap-5">
            <a href="https://www.facebook.com/Nainmahessar" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Facebook</a>
            <a href="https://www.instagram.com/xpcomputer" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Instagram</a>
          </p>
        </div>
        <nav aria-label="Shop" className="flex flex-col gap-3">
          <strong>Shop</strong>
          <Link href={SHOP} className="hover:underline">All products</Link>
          <Link href={shopHref({ sale: "1" })} className="hover:underline">On sale</Link>
          <Link href={DELIVERY_PAGE} className="hover:underline">Delivery and returns</Link>
          <Link href="/help" className="hover:underline">Help and contact</Link>
          <Link href="/components/customerComponents/wishlist" className="hover:underline">Wishlist</Link>
        </nav>
        <nav aria-label="Your account" className="flex flex-col gap-3">
          <strong>Your account</strong>
          <Link href="/components/customerComponents/order" className="hover:underline">Track orders</Link>
          <Link href="/components/customerComponents/payment" className="hover:underline">Payments</Link>
          <Link href={LOGIN} className="hover:underline">Sign in</Link>
        </nav>
      </div>
      <p className="section-shell border-t border-white/20 py-5 text-[15px] text-white/75">© {new Date().getFullYear()} AE Online</p>
    </footer>
  );
}
