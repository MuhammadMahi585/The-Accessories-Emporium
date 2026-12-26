import { NextResponse } from "next/server";
import { ApiError, failure, objectId, readJson } from "@/app/lib/api";
import { readProduct, sameCategory } from "@/app/lib/productInput";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Product from "@/app/models/products";
import { shopChanged } from "@/app/lib/shopData";

export async function PUT(request) {
  try {
    await requireAdmin();
    const body = await readJson(request);
    const id = objectId(body.id, "Product");
    const change = readProduct(body, { partial: true });
    if (change.category) change.category = sameCategory(change.category, await Product.distinct("category"));
    const product = await Product.findByIdAndUpdate(id, change, { returnDocument: "after", runValidators: true });
    if (!product) throw new ApiError("Product not found", 404);
    shopChanged();
    return NextResponse.json({ success: true, product });
  } catch (error) {
    return failure(error);
  }
}
