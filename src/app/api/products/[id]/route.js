import { NextResponse } from "next/server";
import { failure } from "@/app/lib/api";
import { getProductPage } from "@/app/lib/catalog";

export async function GET(_request, { params }) {
  try {
    const page = await getProductPage((await params).id);
    return page ? NextResponse.json({ success: true, ...page }) : NextResponse.json({ success: false, error: "Product not found" }, { status: 404 });
  } catch (error) {
    return failure(error);
  }
}
