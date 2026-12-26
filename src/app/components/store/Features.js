// "Storage: 64 GB" becomes a row with a label. A line without a label takes the whole row.
export default function Features({ items }) {
  if (!items?.length) return null;
  return (
    <section aria-labelledby="features" className="w-full border-t border-[var(--line)] pt-6">
      <h2 id="features" className="text-xl font-extrabold">Features</h2>
      <ul className="mt-3">
        {items.map((item) => {
          const cut = item.indexOf(": ");
          return (
            <li key={item} className="grid gap-x-6 border-b border-[var(--line)] py-2.5 leading-snug last:border-0 sm:grid-cols-[minmax(110px,170px)_1fr]">
              {cut > 0 && cut < 30 ? <><strong>{item.slice(0, cut)}</strong><span className="[overflow-wrap:anywhere]">{item.slice(cut + 2)}</span></> : <span className="sm:col-span-2">{item}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
