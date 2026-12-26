"use client";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="section-shell flex min-h-screen flex-col items-start justify-center py-20">
      <h1 className="display text-4xl sm:text-6xl">This page didn't load</h1>
      <p className="mt-4 text-lg">Please try again. If it keeps happening, call us on <a href="tel:+923042454893" className="font-semibold underline">0304 2454893</a>.</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="brand-button h-12 rounded-full px-7 font-semibold">Try again</button>
        <a href="/" className="flex h-12 items-center rounded-full border border-[var(--ink)] px-7 font-semibold">Go to the home page</a>
      </div>
    </main>
  );
}
