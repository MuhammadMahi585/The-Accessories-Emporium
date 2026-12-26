import crypto from "crypto";
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { ApiError, failure } from "@/app/lib/api";
import { fileKind } from "@/app/lib/fileKind";
import { limit } from "@/app/lib/rateLimit";
import { requireUser } from "@/app/lib/requireAdmin";

const MB = 1024 * 1024;

export async function POST(request) {
  try {
    const user = await requireUser();
    const admin = user.type === "admin";
    await limit("upload", user.userId, admin ? 1500 : 20, 60);

    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!file || typeof file === "string") throw new ApiError("Choose a file first.");
    if (file.size > 5 * MB) throw new ApiError("The file must be under 5MB.", 413);

    // The type comes from the file's own bytes, not from its name or what the browser claims.
    const bytes = Buffer.from(await file.arrayBuffer());
    const kind = fileKind(bytes);
    if (!kind || (kind.video && !admin)) throw new ApiError(admin ? "Use a JPG, PNG, WebP, PDF, MP4 or WebM file." : "Use a JPG, PNG, WebP or PDF file.");

    const blob = await put(`${kind.video ? "videos" : "images"}/${crypto.randomUUID()}.${kind.extension}`, bytes, { access: "public", contentType: kind.type });
    return NextResponse.json({ success: true, url: blob.url });
  } catch (error) {
    return failure(error);
  }
}
