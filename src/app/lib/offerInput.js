import { MAX_PERCENT } from "./pricing";

const text = (value, max) => (typeof value === "object" ? "" : String(value ?? "")).trim().slice(0, max);

function date(value, label) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) throw new Error(`${label} is not a valid date.`);
  return parsed;
}

export function percentValue(value) {
  const number = Number(value || 0);
  if (!Number.isFinite(number) || number < 0 || number > MAX_PERCENT) {
    throw new Error(`Discount must be between 0 and ${MAX_PERCENT} percent.`);
  }
  return number;
}

export function readOffer(body) {
  const kind = body.kind === "amount" ? "amount" : "percent";
  const scope = ["category", "products"].includes(body.scope) ? body.scope : "all";
  const code = text(body.code, 24).toUpperCase();
  const value = Number(body.value);

  const offer = {
    title: text(body.title, 80),
    description: text(body.description, 200),
    code,
    kind,
    value,
    scope,
    category: scope === "category" ? text(body.category, 80) : "",
    products: scope === "products" ? [...new Set((Array.isArray(body.products) ? body.products : []).map(String).filter((id) => /^[a-f\d]{24}$/i.test(id)))] : [],
    minOrder: code ? Math.max(0, Number(body.minOrder) || 0) : 0,
    startsAt: date(body.startsAt, "Start date"),
    endsAt: date(body.endsAt, "End date"),
    active: body.active !== false,
    showOnHome: body.showOnHome !== false,
  };

  if (!offer.title) throw new Error("Give the offer a title.");
  if (!(value > 0)) throw new Error("The discount must be more than 0.");
  if (kind === "percent") percentValue(value);
  if (kind === "amount" && !code) throw new Error("A fixed rupee discount needs a coupon code.");
  if (code && !/^[A-Z0-9-]{3,24}$/.test(code)) throw new Error("Codes use 3 to 24 letters, numbers or dashes.");
  if (scope === "category" && !offer.category) throw new Error("Choose a category.");
  if (scope === "products" && !offer.products.length) throw new Error("Choose at least one product.");
  if (offer.startsAt && offer.endsAt && offer.endsAt <= offer.startsAt) throw new Error("The end date must be after the start date.");
  return offer;
}
