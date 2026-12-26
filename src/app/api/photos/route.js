import crypto from "crypto";
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { ApiError, failure, readJson, text } from "@/app/lib/api";
import { fetchPhoto } from "@/app/lib/fetchPhoto";
import { fileKind } from "@/app/lib/fileKind";
import { searchPhotos } from "@/app/lib/photoSearch";
import { limit } from "@/app/lib/rateLimit";
import { requireAdmin } from "@/app/lib/requireAdmin";

// Finds photos on the web for a product name.
export async function GET(request) {
  try {
    const { userId } = await requireAdmin();
    const name = text(new URL(request.url).searchParams.get("q"), 120);
    if (name.length < 3) throw new ApiError("Type the product name first.");
    // Enough for a whole Excel file of new products.
    await limit("photo-search", userId, 600, 60);
    return NextResponse.json({ success: true, photos: await searchPhotos(name) });
  } catch (error) {
    return failure(error);
  }
}

// Saves a chosen photo to the store's own storage.
export async function POST(request) {
  try {
    const { userId } = await requireAdmin();
    await limit("photo-import", userId, 1500, 60);
    const bytes = await fetchPhoto(text((await readJson(request)).url, 2000));
    const kind = fileKind(bytes);
    if (!kind?.type.startsWith("image/")) throw new ApiError("That file is not a JPG, PNG or WebP photo. Choose a different one.");
    const blob = await put(`images/${crypto.randomUUID()}.${kind.extension}`, bytes, { access: "public", contentType: kind.type });
    return NextResponse.json({ success: true, url: blob.url });
  } catch (error) {
    return failure(error);
  }
}
