import { ApiError, storedFile, text } from "./api";
import { percentValue } from "./offerInput";

function number(value, label, whole) {
  const result = value === "" || value === null || typeof value === "object" ? NaN : Number(value);
  if (!Number.isFinite(result) || result < 0 || result > 1e9 || (whole && !Number.isInteger(result))) {
    throw new ApiError(`Enter a valid ${label}${whole ? " as a whole number" : ""}.`);
  }
  return result;
}

function photo(value) {
  const url = text(value, 1000);
  if (url && !/^https:\/\/[^\s"'<>]+$/.test(url) && !/^\/[^/\\\s][^\s"'<>]*$/.test(url)) throw new ApiError("Photo links must start with https://");
  return url;
}

const photos = (value, max) => (Array.isArray(value) ? value.map(photo).filter(Boolean).slice(0, max) : []);

// Keeps only the fields an admin may set. With partial, fields that were not sent stay unchanged.
export function readProduct(body, { partial = false } = {}) {
  const product = {};
  const has = (field) => !partial || body[field] !== undefined;

  for (const [field, label, max] of [["name", "Product name", 160], ["category", "Category", 60], ["description", "Description", 5000]]) {
    if (!has(field)) continue;
    product[field] = text(body[field], max);
    if (!product[field]) throw new ApiError(`${label} is required.`);
  }
  if (has("price")) product.price = number(body.price, "price");
  if (has("stock")) product.stock = number(body.stock, "stock", true);
  if (has("subcategory")) product.subcategory = text(body.subcategory, 80);
  if (has("displayImage")) product.displayImage = photo(body.displayImage);
  if (has("features")) product.features = Array.isArray(body.features) ? body.features.map((item) => text(item, 160)).filter(Boolean).slice(0, 12) : [];
  if (has("images")) product.images = photos(body.images, 12);
  if (has("spinImages")) product.spinImages = photos(body.spinImages, 72);
  if (has("videoUrl")) product.videoUrl = body.videoUrl ? storedFile(body.videoUrl) : "";
  if (has("discountPercent")) {
    try {
      product.discountPercent = percentValue(body.discountPercent);
    } catch (error) {
      throw new ApiError(error.message);
    }
    const ends = body.discountEndsAt ? new Date(text(body.discountEndsAt, 40)) : null;
    if (ends && Number.isNaN(ends.getTime())) throw new ApiError("The discount end date is not valid.");
    product.discountEndsAt = ends;
  }
  return product;
}

// "usb flash drives" joins the existing "USB Flash Drives" instead of starting a second category.
export const sameCategory = (name, existing) => existing.find((item) => item.toLowerCase() === name.toLowerCase()) || name;
