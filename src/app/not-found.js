import Link from "next/link";
import StoreShell from "./components/store/StoreShell";
import { SHOP } from "./lib/format";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <StoreShell>
      <div className="section-shell flex min-h-[60vh] flex-col items-start justify-center py-20">
        <h1 className="display text-4xl sm:text-6xl">We can't find that page</h1>
        <p className="mt-4 text-lg">It may have been removed, or the address has a typing mistake.</p>
        <Link href={SHOP} className="brand-button mt-7 inline-flex h-12 items-center rounded-full px-7 font-semibold">See all products</Link>
      </div>
    </StoreShell>
  );
}
