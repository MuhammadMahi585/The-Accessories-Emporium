// A smaller copy of a stored photo, made by the site itself. Other addresses stay as they are.
export const thumb = (url, width = 384) => (/^https:\/\/[\w-]+\.public\.blob\.vercel-storage\.com\//.test(url || "") ? `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=75` : url);
export const rupees = (value) => `Rs. ${Math.round(Number(value) || 0).toLocaleString("en-US")}`;
export const FALLBACK_IMAGE = "/assets/Image/accessories.png";
export const photoOf = (product) => product?.displayImage || product?.images?.[0] || FALLBACK_IMAGE;
const slug = (name = "") => name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z\d]+/g, "-").slice(0, 70).replace(/^-+|-+$/g, "");
export const productHref = (product) => `/product/${[slug(product.name), product._id].filter(Boolean).join("-")}`;
// Best average first, then the one more customers reviewed, then the newest. Products without a review come last.
export const byRating = (a, b) => (b.rating || 0) - (a.rating || 0) || (b.ratingCount || 0) - (a.ratingCount || 0) || new Date(b.createdAt) - new Date(a.createdAt);
export const SHOP = "/shop";
export const LOGIN = "/components/authentication/login";
export const shopHref = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return query ? `${SHOP}?${query}` : SHOP;
};
// "Headsets | Headphones | Mic" reads better as "Headsets".
export const shortCategory = (name = "") => name.split("|")[0].trim();
export const offerLabel = (offer) => (offer.kind === "amount" ? `Rs. ${offer.value.toLocaleString("en-US")} off` : `${offer.value}% off`);
// Which built-in 3D model stands for a category, and the light colour that goes with it.
export const modelFor = (category = "") => {
  if (/headset|headphone|earphone|earbud/i.test(category)) return "headset";
  if (/keyboard/i.test(category)) return "keyboard";
  if (/\b(mouse|mice)\b(?! ?pad)/i.test(category)) return "mouse";
  if (/laptop|notebook/i.test(category) && !/accessor|bag|stand|charger|cool/i.test(category)) return "laptop";
  if (/monitor|\blcd\b|\bled\b/i.test(category)) return "monitor";
  if (/speaker|soundbar/i.test(category)) return "speaker";
  if (/hard drive|\bssd\b|solid.state/i.test(category)) return "ssd";
  if (/usb|flash drive/i.test(category)) return "usb";
  return null;
};
const TONES = { headset: "#ffd21f", ssd: "#e0242b", usb: "#f3f3f1", keyboard: "#ff8a3d", mouse: "#f3f3f1", laptop: "#ffd21f", monitor: "#e0242b", speaker: "#ff8a3d" };
const OTHER_TONES = ["#ffd21f", "#ff8a3d", "#f3f3f1", "#e0242b"];
// A category without a model still gets a colour of its own, and always the same one.
export const toneFor = (category = "") =>
  TONES[modelFor(category)] || OTHER_TONES[[...category].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % OTHER_TONES.length];
