"use client";
import { FiSearch } from "react-icons/fi";

// The button and result line of the online lookup. The product form owns the request.
export default function DetailsFinder({ ready, state, onFind }) {
  return (
    <div className="rounded-2xl bg-[var(--surface-2)] p-4">
      <p className="font-semibold">Description and features from the web</p>
      <p className="mt-1 text-[var(--ink-soft)]">Filled in by itself when you type the name of a new product. Check them against the box before you save.</p>
      <button type="button" disabled={!ready || state.busy} onClick={onFind} className="mt-3 inline-flex h-11 items-center gap-2 rounded-full border border-[var(--ink)] bg-white px-5 font-semibold disabled:border-[var(--line)] disabled:text-[var(--ink-soft)]">
        <FiSearch aria-hidden="true" />{state.busy ? "Searching the web, up to a minute" : ready ? "Find them now" : "Type the product name first"}
      </button>
      <p role="status" className="sr-only">{state.busy ? "Searching the web" : state.sources ? "Description and features are filled in." : ""}</p>
      {state.error && <p role="alert" className="mt-3 text-[var(--sale)]">{state.error}</p>}
      {state.sources?.length > 0 && (
        <p className="mt-3 [overflow-wrap:anywhere]">Taken from {state.sources.map((source, index) => <span key={source.url}>{index > 0 && ", "}<a href={source.url} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">{new URL(source.url).hostname.replace(/^www\./, "")}</a></span>)}</p>
      )}
    </div>
  );
}
