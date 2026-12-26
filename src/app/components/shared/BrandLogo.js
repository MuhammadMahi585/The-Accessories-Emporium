export default function BrandLogo({ className = "" }) {
  return (
    <span className={`flex select-none items-center gap-2 text-[1.35rem] font-black max-[359px]:text-[1.15rem] leading-none ${className}`.trim()}>
      <span className="display flex h-9 items-center rounded-lg bg-[var(--sun)] px-2 text-[#111]">AE</span>{" "}
      <span className="display">Online</span>
    </span>
  );
}
