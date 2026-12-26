import Link from "next/link";
import StoreShell from "../components/store/StoreShell";
import { HELP } from "../lib/help";
import { SHOP } from "../lib/format";
import { StructuredData } from "../lib/seo";
import { STORE, STORE_NAME } from "../lib/store";

export const metadata = {
  title: "Help and contact",
  description: `How to order, pay and track at ${STORE_NAME}. ${STORE.street}, ${STORE.city}. Call ${STORE.phone}.`,
  alternates: { canonical: "/help" },
};

export default function HelpPage() {
  return (
    <StoreShell>
      <StructuredData data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: HELP.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) }} />
      <div className="section-shell grid gap-12 py-12 lg:grid-cols-[1fr_1.7fr] lg:py-20">
        <div>
          <h1 className="display text-4xl sm:text-5xl">Help and contact</h1>
          <p className="mt-6 text-lg">{STORE_NAME}<br />{STORE.street}, {STORE.city}</p>
          <a href={`tel:${STORE.phoneLink}`} className="brand-button mt-6 inline-flex h-12 items-center rounded-full px-7 font-semibold">Call {STORE.phone}</a>
          <p className="mt-6"><Link href={SHOP} className="font-semibold underline underline-offset-4">See all products</Link></p>
        </div>
        <dl>
          {HELP.map(([question, answer]) => (
            <div key={question} className="border-t border-[var(--line)] py-6 first:border-0 first:pt-0">
              <dt className="text-xl font-bold">{question}</dt>
              <dd className="mt-2 max-w-prose text-lg text-[var(--ink-soft)]">{answer}</dd>
            </div>
          ))}
        </dl>
      </div>
    </StoreShell>
  );
}
