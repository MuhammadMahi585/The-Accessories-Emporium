import { NextResponse } from "next/server";
import { ApiError, failure, objectId, readJson, text } from "@/app/lib/api";
import dbConnect from "@/app/lib/db";
import { getLiveOffers } from "@/app/lib/liveOffers";
import { withPrice } from "@/app/lib/pricing";
import { readProduct, sameCategory } from "@/app/lib/productInput";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Product from "@/app/models/products";
import { shopChanged } from "@/app/lib/shopData";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = text(searchParams.get("search"), 100);
    const category = text(searchParams.get("category"), 80);
    const query = {};
    if (search) query.$text = { $search: search };
    if (category && category !== "All") query.category = category;

    await dbConnect();
    const [products, categories, offers] = await Promise.all([Product.find(query).lean(), Product.distinct("category"), getLiveOffers()]);
    return NextResponse.json({ success: true, data: products.map((product) => withPrice(product, offers)), categories: ["All", ...categories] });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request) {
  try {
    await requireAdmin();
    const product = readProduct(await readJson(request));
    if (!product.images.length && !product.displayImage) throw new ApiError("Add at least one photo.");
    product.category = sameCategory(product.category, await Product.distinct("category"));
    const data = await Product.create(product);
    shopChanged();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return failure(error);
  }
}

export async function DELETE(request) {
  try {
    await requireAdmin();
    const removed = await Product.findByIdAndDelete(objectId((await readJson(request)).id, "Product"));
    if (!removed) throw new ApiError("Product not found", 404);
    shopChanged();
    return NextResponse.json({ success: true });
  } catch (error) {
    return failure(error);
  }
}
