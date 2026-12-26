import { NextResponse } from "next/server";
import { ApiError, failure, readJson, text } from "@/app/lib/api";
import { findDetails } from "@/app/lib/productDetails";
import { limit } from "@/app/lib/rateLimit";
import { requireAdmin } from "@/app/lib/requireAdmin";

// Searching the web takes longer than a normal request.
export const maxDuration = 240;

// Looks up a product's description and features online. Nothing is saved until the admin saves the form.
export async function POST(request) {
  try {
    const { userId } = await requireAdmin();
    const name = text((await readJson(request)).name, 160);
    if (name.length < 5) throw new ApiError("Type the brand and model first.");
    await limit("product-details", userId, 40, 60);
    return NextResponse.json({ success: true, ...(await findDetails(name)) });
  } catch (error) {
    return failure(error);
  }
}
