import crypto from "crypto";
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { ApiError, failure, readJson, text } from "@/app/lib/api";
import { fetchPhoto } from "@/app/lib/fetchPhoto";
import { fileKind } from "@/app/lib/fileKind";
import { limit } from "@/app/lib/rateLimit";
import { requireAdmin } from "@/app/lib/requireAdmin";

// Finds photos on the web for a product name.
export async function GET(request) {
  try {
    const { userId } = await requireAdmin();
    const name = text(new URL(request.url).searchParams.get("q"), 120);
    if (name.length < 3) throw new ApiError("Type the product name first.");
    const key = process.env.BRAVE_SEARCH_API_KEY;
    if (!key) throw new ApiError("Photo search isn't switched on yet. Add BRAVE_SEARCH_API_KEY to your settings, then restart the site.", 501);
    await limit("photo-search", userId, 60, 60);

    const query = new URLSearchParams({ q: `${name} product`, count: "30", safesearch: "strict" });
    const response = await fetch(`https://api.search.brave.com/res/v1/images/search?${query}`, {
      headers: { "X-Subscription-Token": key, Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    if (!response?.ok) {
      console.error("Photo search failed:", response?.status ?? "no answer");
      throw new ApiError([401, 403, 422].includes(response?.status) ? "The photo search key was refused. Check BRAVE_SEARCH_API_KEY." : response?.status === 429 ? "The photo search limit is used up for now. Try again later." : "Photo search is not answering. Try again in a minute.", 502);
    }
    const found = (await response.json()).results || [];
    const photos = found
      .map((item) => ({ url: item.properties?.url, preview: item.thumbnail?.src, title: text(item.title, 120), site: text(item.source, 80), width: Number(item.properties?.width) || 0, height: Number(item.properties?.height) || 0 }))
      .filter((item) => [item.url, item.preview].every((link) => typeof link === "string" && link.startsWith("https://")))
      .filter((item) => !item.width || Math.min(item.width, item.height) >= 300)
      .slice(0, 18);
    return NextResponse.json({ success: true, photos });
  } catch (error) {
    return failure(error);
  }
}

// Saves a chosen photo to the store's own storage.
export async function POST(request) {
  try {
    const { userId } = await requireAdmin();
    await limit("photo-import", userId, 300, 60);
    const bytes = await fetchPhoto(text((await readJson(request)).url, 2000));
    const kind = fileKind(bytes);
    if (!kind?.type.startsWith("image/")) throw new ApiError("That file is not a JPG, PNG or WebP photo. Choose a different one.");
    const blob = await put(`images/${crypto.randomUUID()}.${kind.extension}`, bytes, { access: "public", contentType: kind.type });
    return NextResponse.json({ success: true, url: blob.url });
  } catch (error) {
    return failure(error);
  }
}
