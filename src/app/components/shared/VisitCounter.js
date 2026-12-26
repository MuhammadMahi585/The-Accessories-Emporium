"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";

const KEY = "ae_visit";
const HALF_HOUR = 30 * 60000;
let kept = null;
let arrived = true;
// Time on the page before, sent together with the next page so one message can't overtake the other.
let earlier = null;

// A visit ends after half an hour without anything happening.
function current() {
  let saved = kept;
  try {
    saved = JSON.parse(localStorage.getItem(KEY)) || kept;
  } catch {}
  const fresh = !saved?.visit || Date.now() - saved.at > HALF_HOUR;
  kept = { visitor: saved?.visitor || crypto.randomUUID(), visit: fresh ? crypto.randomUUID() : saved.visit, at: Date.now() };
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {}
  return { visitor: kept.visitor, visit: kept.visit };
}

// Counts pages and the time they are really used, for the admin's visitors page.
export default function VisitCounter() {
  const pathname = usePathname();
  const { auth } = useAuth();
  const off = auth.isLoading || auth.role === "admin" || pathname.startsWith("/components/dashboard/admin");

  useEffect(() => {
    if (off || !window.crypto?.randomUUID || !navigator.sendBeacon) return undefined;
    let seconds = 0;
    let used = Date.now();
    const send = (extra) => {
      const body = { ...current(), path: pathname, seconds, ...extra };
      seconds = 0;
      navigator.sendBeacon("/api/visits", new Blob([JSON.stringify(body)], { type: "application/json" }));
    };
    send({ open: true, ...(earlier ? { earlier } : {}), ...(arrived ? { referrer: document.referrer, search: window.location.search } : {}) });
    arrived = false;
    earlier = null;

    const touch = () => { used = Date.now(); };
    const flush = () => seconds && send();
    const leave = () => document.hidden && flush();
    const clock = setInterval(() => {
      // Time only counts while the page is in front and someone did something in the last two minutes.
      if (!document.hidden && Date.now() - used < 120000) seconds += 1;
      if (seconds >= 60) send();
    }, 1000);
    const signs = ["pointerdown", "pointermove", "keydown", "scroll"];
    for (const sign of signs) window.addEventListener(sign, touch, { passive: true });
    document.addEventListener("visibilitychange", leave);
    // Some browsers only report the closing of a page this way.
    window.addEventListener("pagehide", flush);
    return () => {
      clearInterval(clock);
      for (const sign of signs) window.removeEventListener(sign, touch);
      document.removeEventListener("visibilitychange", leave);
      window.removeEventListener("pagehide", flush);
      earlier = seconds ? { path: pathname, seconds } : null;
    };
  }, [pathname, off]);

  return null;
}
