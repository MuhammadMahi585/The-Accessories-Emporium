import { NextResponse } from "next/server";
import mongoose from "mongoose";

// A message that is safe to show the caller. Any other error is logged and answered with a general message.
export class ApiError extends Error {
  constructor(message, status = 400, headers) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

export function failure(error) {
  const known = error instanceof ApiError;
  const invalid = error instanceof mongoose.Error.ValidationError;
  if (!known && !invalid) console.error(error);
  const message = known ? error.message : invalid ? Object.values(error.errors)[0]?.message || "Check the details and try again." : "Something went wrong. Please try again.";
  return NextResponse.json({ success: false, message, error: message }, { status: known ? error.status : invalid ? 400 : 500, headers: error.headers });
}

export async function readJson(request) {
  let body = null;
  try {
    body = await request.json();
  } catch {}
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ApiError("The request could not be read.");
  return body;
}

// Only plain text passes. Objects such as {"$ne": null} would otherwise reach the database as search operators.
export function text(value, max = 200) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string" && typeof value !== "number") throw new ApiError("One of the details is not valid.");
  return String(value).trim().slice(0, max);
}

// The delivery charge in whole rupees. Null when it has not been decided yet.
export function charge(value) {
  if (value === undefined || value === null || value === "") return null;
  const amount = typeof value === "object" || typeof value === "boolean" ? NaN : Number(value);
  if (!Number.isInteger(amount) || amount < 0 || amount > 50000) throw new ApiError("Enter the delivery charge as a whole number of rupees.");
  return amount;
}

export function objectId(value, label = "Item") {
  if (typeof value !== "string" || !/^[a-f\d]{24}$/i.test(value)) throw new ApiError(`${label} not found.`, 404);
  return value;
}

// Files must come from this store's own upload storage.
export function storedFile(value) {
  const url = text(value, 600);
  let host = "";
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:") host = parsed.hostname;
  } catch {}
  if (!host.endsWith(".public.blob.vercel-storage.com")) throw new ApiError("Upload the file here instead of using a link.");
  return url;
}
