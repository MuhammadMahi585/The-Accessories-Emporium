"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { fromGoogleAd, startGoogleAds } from "@/app/lib/googleAds";

// Someone who clicked an ad gets Google's script at once, because it reads the click from the address.
// For everyone else it waits until the page is ready.
export default function GoogleAdsTag() {
  const pathname = usePathname();
  // Sign-in and admin addresses can hold private details, so nothing starts there.
  const off = /^\/components\/(authentication|dashboard)/.test(pathname);

  useEffect(() => {
    if (off) return undefined;
    if (fromGoogleAd(window.location.search)) return startGoogleAds();
    let timer;
    const later = () => { timer = setTimeout(startGoogleAds, 2000); };
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", later);
    };
  }, [off]);

  return null;
}
