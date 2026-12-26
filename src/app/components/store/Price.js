import { rupees } from "@/app/lib/format";

export default function Price({ product, large = false }) {
  const { listPrice, salePrice, offPercent } = product;
  return (
    <p className="flex flex-wrap items-baseline gap-x-2.5">
      <strong className={`${large ? "text-4xl" : "text-xl"} font-bold tracking-tight ${offPercent ? "text-[var(--sale)]" : ""}`}>{rupees(salePrice)}</strong>
      {offPercent > 0 && (
        <s className={`${large ? "text-xl" : "text-[15px]"} text-[var(--ink-soft)]`}>
          <span className="sr-only">Was </span>
          {rupees(listPrice)}
        </s>
      )}
    </p>
  );
}
