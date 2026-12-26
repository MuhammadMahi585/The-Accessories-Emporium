export const STORE_NAME = "AE Online";
export const ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];
// The shop's public address. Vercel gives its own, and a leftover localhost address is ignored there.
const addresses = [process.env.NEXT_PUBLIC_APP_URL, process.env.APP_URL, process.env.NEXTAUTH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`];
export const SITE_ADDRESS = (addresses.find((item) => item && !(process.env.VERCEL && /\/\/(localhost|127\.)/.test(item))) || "").replace(/\/+$/, "");
export const SITE_URL = SITE_ADDRESS || "http://localhost:3000";
export const STORE = {
  street: "Satellite 6th Road",
  city: "Rawalpindi",
  country: "PK",
  phone: "0304 2454893",
  phoneLink: "+923042454893",
  facebook: "https://www.facebook.com/Nainmahessar",
  instagram: "https://www.instagram.com/xpcomputer",
};
