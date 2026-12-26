import { Archivo } from "next/font/google";
import Script from "next/script";
import GoogleAdsTag from "./components/shared/GoogleAdsTag";
import VisitCounter from "./components/shared/VisitCounter";
import { AuthProvider } from "./context/AuthContext";
import { StoreProvider } from "./context/StoreContext";
import "./globals.css";
import { StructuredData, storeData } from "./lib/seo";
import { SITE_URL, STORE, STORE_NAME } from "./lib/store";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${STORE_NAME} | Computer accessories in ${STORE.city}`, template: `%s | ${STORE_NAME}` },
  description: `Headsets, SSDs, USB drives and computer accessories. Order online or visit ${STORE.street}, ${STORE.city}. Pay by cash on delivery, JazzCash, EasyPaisa or bank transfer.`,
  applicationName: STORE_NAME,
  openGraph: { siteName: STORE_NAME, type: "website", locale: "en_PK" },
  twitter: { card: "summary_large_image" },
  // The code Google Search Console gives you to prove the site is yours.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="google-adsense-account" content="ca-pub-3084047545747464"></meta>
      </head>
      <body className={`${archivo.variable} overflow-x-clip`}>
        <StructuredData data={storeData} />
        <AuthProvider>
          <StoreProvider>{children}</StoreProvider>
          <VisitCounter />
          <GoogleAdsTag />
        </AuthProvider>
        {/* Ads wait until the page is ready, so they never slow it down. */}
        <Script src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3084047545747464" crossOrigin="anonymous" strategy="lazyOnload" />
      </body>
    </html>
  )
}
