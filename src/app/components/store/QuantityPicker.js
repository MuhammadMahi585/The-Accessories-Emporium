"use client";
import { FiMinus, FiPlus } from "react-icons/fi";

export default function QuantityPicker({ value, max, onChange, disabled = false }) {
  const button = "flex h-full w-11 items-center justify-center disabled:text-[#a5a5a1]";
  return (
    <div role="group" aria-label="Quantity" className="flex h-12 w-fit items-center rounded-full border border-[#8a8a86]">
      <button type="button" aria-label="One fewer" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)} className={button}><FiMinus /></button>
      <span aria-live="polite" className="min-w-8 text-center font-semibold tabular-nums">{value}</span>
      <button type="button" aria-label="One more" disabled={disabled || value >= max} onClick={() => onChange(value + 1)} className={button}><FiPlus /></button>
    </div>
  );
}
