import Link from "next/link";
import StoreShell from "../components/store/StoreShell";
import { DELIVERY_PAGE, RULES } from "../lib/delivery";
import { SHOP } from "../lib/format";
import { STORE, STORE_NAME } from "../lib/store";

export const metadata = {
  title: "Delivery and returns",
  description: `Cash on delivery, separate delivery charges and returns at ${STORE_NAME}. Check your product when you collect it and give it back to the rider if there is a problem.`,
  alternates: { canonical: DELIVERY_PAGE },
};

export default function DeliveryPage() {
  return (
    <StoreShell>
      <div className="section-shell grid gap-12 py-12 lg:grid-cols-[1fr_1.7fr] lg:py-20">
        <div>
          <h1 className="display text-4xl sm:text-5xl">Delivery and returns</h1>
          <a href={`tel:${STORE.phoneLink}`} className="brand-button mt-6 inline-flex h-12 items-center rounded-full px-7 font-semibold">Call {STORE.phone}</a>
          <p className="mt-6"><Link href={SHOP} className="font-semibold underline underline-offset-4">See all products</Link></p>
        </div>
        <div>
          {RULES.map(([title, lines]) => (
            <section key={title} className="border-t border-[var(--line)] py-7 first:border-0 first:pt-0">
              <h2 className="text-2xl font-bold">{title}</h2>
              {lines.map((line) => <p key={line} className="mt-3 max-w-prose text-lg">{line}</p>)}
            </section>
          ))}
        </div>
      </div>
    </StoreShell>
  );
}
