"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import axios from "axios";
import { useAuth } from "@/app/context/AuthContext";
import { LOGIN } from "@/app/lib/format";
import StoreShell from "../store/StoreShell";

const pages = [
  ["Orders", "/components/customerComponents/order"],
  ["Payments", "/components/customerComponents/payment"],
  ["Profile", "/components/customerComponents/profile"],
];

// Loads one or more account addresses, and sends people who are signed out to sign in and back.
export function useAccountData(...urls) {
  const { auth } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const key = urls.join("|");
  const signIn = useCallback(() => router.replace(`${LOGIN}?next=${encodeURIComponent(pathname)}`), [router, pathname]);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setData((await Promise.all(key.split("|").map((url) => axios.get(url)))).map((reply) => reply.data));
    } catch (problem) {
      if (problem.response?.status === 401) return window.location.replace(`${LOGIN}?next=${encodeURIComponent(pathname)}`);
      setFailed(true);
    }
  }, [key, pathname]);

  useEffect(() => {
    if (auth.isLoading) return;
    if (!auth.isAuthenticated) signIn();
    else if (auth.role === "admin") router.replace("/components/dashboard/admin");
    else load();
  }, [auth, router, load, signIn]);

  return { data, failed, load };
}

export default function AccountPage({ title, state, children }) {
  const pathname = usePathname();
  return (
    <StoreShell>
      <div className="section-shell min-h-[70vh] pb-20 pt-10">
        <h1 className="display text-4xl sm:text-5xl">{title}</h1>
        <nav aria-label="Account" className="no-scrollbar mb-9 mt-6 flex gap-7 overflow-x-auto border-b border-[var(--line)]">
          {pages.map(([label, href]) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} className={`flex h-12 shrink-0 items-center border-b-[3px] font-semibold ${pathname === href ? "border-[var(--ink)]" : "border-transparent hover:border-[var(--line)]"}`}>{label}</Link>
          ))}
        </nav>
        {state.failed ? (
          <div className="rounded-2xl bg-[var(--surface-2)] px-6 py-16 text-center">
            <p role="alert" className="text-xl font-bold">This page didn't load.</p>
            <button type="button" onClick={state.load} className="brand-button mt-5 h-12 rounded-full px-7 font-semibold">Try again</button>
          </div>
        ) : state.data ? children : (
          <div role="status" className="flex flex-col gap-5">
            <span className="sr-only">Loading</span>
            {[0, 1].map((index) => <div key={index} className="h-52 animate-pulse rounded-2xl bg-[var(--surface-2)]" />)}
          </div>
        )}
      </div>
    </StoreShell>
  );
}

export function EmptyState({ title, text, href, action }) {
  return (
    <div className="rounded-2xl bg-[var(--surface-2)] px-6 py-16 text-center">
      <p className="text-2xl font-bold">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-lg text-[var(--ink-soft)]">{text}</p>
      <Link href={href} className="brand-button mt-6 inline-flex h-12 items-center rounded-full px-7 font-semibold">{action}</Link>
    </div>
  );
}

export const day = (value) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const orderNumber = (id) => `#${String(id).slice(-6).toUpperCase()}`;
