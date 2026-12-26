import crypto from "crypto";
import dbConnect from "./db";
import { ApiError } from "./api";
import RateLimit from "@/app/models/rateLimit";

const MINUTE = 60 * 1000;

// Vercel sets these headers itself, so a visitor cannot change them there.
export const addressOf = (request) =>
  request.headers.get("x-real-ip") || (request.headers.get("x-forwarded-for") || "").split(",").pop().trim() || "unknown";

// Counts tries in the database, so the limit holds across every server copy.
export async function limit(name, who, max, minutes) {
  await dbConnect();
  const slot = Math.floor(Date.now() / (minutes * MINUTE));
  const key = crypto.createHash("sha256").update(`${name}|${who}|${slot}`).digest("hex");
  const update = { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((slot + 2) * minutes * MINUTE) } };
  const run = () => RateLimit.findOneAndUpdate({ key }, update, { upsert: true, returnDocument: "after" });
  // Two first requests at the same moment can collide on the unique key; the second try succeeds.
  const entry = await run().catch((error) => (error.code === 11000 ? run() : Promise.reject(error)));
  if (entry.count > max) {
    const seconds = Math.ceil(((slot + 1) * minutes * MINUTE - Date.now()) / 1000);
    throw new ApiError(`Too many tries. Wait ${Math.max(1, Math.ceil(seconds / 60))} minutes and try again.`, 429, { "Retry-After": String(seconds) });
  }
}
