// Tells Google Ads when a customer places an order. Off until NEXT_PUBLIC_GOOGLE_ADS_TAG is set.
// The setting is the "send_to" value Google Ads gives for a Purchase conversion, like AW-123456789/AbC-dEf.
export const readTag = (value = "") => value.trim().match(/^(AW-\d+)\/[\w-]+$/) || null;
const tag = readTag(process.env.NEXT_PUBLIC_GOOGLE_ADS_TAG);

// What Google adds to the address when someone clicks an ad. iPhones often get gbraid or wbraid.
export const fromGoogleAd = (search = "") => ["gclid", "gbraid", "wbraid", "gad_source"].some((name) => new URLSearchParams(search).has(name));

// Google's script reads the exact "arguments" object, so this can't be an arrow function.
function gtag() {
  window.dataLayer.push(arguments);
}

let started = false;
export function startGoogleAds() {
  if (!tag || started) return;
  started = true;
  window.dataLayer = window.dataLayer || [];
  gtag("js", new Date());
  gtag("config", tag[1]);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${tag[1]}`;
  document.head.appendChild(script);
}

// Only the amount and the order's own number are sent, never the customer's details.
// Google counts each number once, so a repeated message is not a second sale.
export function reportOrder(id, total) {
  if (!tag) return;
  startGoogleAds();
  gtag("event", "conversion", { send_to: tag[0], value: total, currency: "PKR", transaction_id: String(id) });
}
