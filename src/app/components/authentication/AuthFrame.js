"use client";
import { useId, useState } from "react";
import Scene3D from "../store/Scene3D";

// One dark stage for every account page: the product on the left, the form on a white sheet.
export default function AuthFrame({ kind = "headset", tone = "#ffd21f", title, intro, children }) {
  return (
    <div className="auth-stage" style={{ "--tone": tone }}>
      <div className="section-shell grid items-center gap-x-16 pb-12 lg:min-h-[calc(100svh-76px)] lg:grid-cols-[1.15fr_1fr] lg:py-12">
        <div className="auth-product relative my-5 h-44 sm:my-7 sm:h-60 lg:my-0 lg:h-[min(640px,70svh)]">
          <div aria-hidden="true" className="auth-disc" />
          <Scene3D kind={kind} label={`3D ${kind}. Drag to turn it.`} className="relative h-full overflow-hidden" />
        </div>
        <div className="auth-sheet relative w-full max-w-[520px] justify-self-center rounded-3xl bg-white p-6 text-[var(--ink)] sm:p-10 lg:justify-self-end">
          <h1 className="display text-[2.1rem] sm:text-[2.6rem]">{title}</h1>
          {intro && <p className="mt-3 text-lg text-[var(--ink-soft)]">{intro}</p>}
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}

const box = "h-[52px] w-full rounded-xl border border-[#8a8a86] bg-white px-4 text-base text-[var(--ink)]";

export function Field({ label, hint, className = "", children, ...input }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} className={box} {...input} />
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-[15px] text-[var(--ink-soft)]">{hint}</p>}
    </div>
  );
}

export function PasswordField({ label = "Password", hint, aside, ...input }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="font-semibold">{label}</label>
        {aside}
      </div>
      <div className="relative">
        <input id={id} type={shown ? "text" : "password"} maxLength={72} aria-describedby={hint ? `${id}-hint` : undefined} className={`${box} auth-password pr-20`} {...input} />
        <button type="button" aria-pressed={shown} aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)} className="absolute right-1 top-1 h-11 rounded-lg px-3 font-semibold hover:bg-[var(--surface-2)]">{shown ? "Hide" : "Show"}</button>
      </div>
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-[15px] text-[var(--ink-soft)]">{hint}</p>}
    </div>
  );
}

export function Submit({ busy, busyText, children }) {
  return <button type="submit" disabled={busy} className="h-[52px] w-full rounded-full bg-[var(--sun)] text-lg font-bold text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-white disabled:opacity-60">{busy ? busyText : children}</button>;
}

export const Problem = ({ children }) => (children ? <p role="alert" className="rounded-xl bg-[#fdecec] px-4 py-3 font-medium text-[#a01016]">{children}</p> : null);
