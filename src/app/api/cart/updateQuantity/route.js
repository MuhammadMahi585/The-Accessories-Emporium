import { NextResponse } from "next/server";
import { ApiError, failure, objectId, readJson } from "@/app/lib/api";
import { requireUser } from "@/app/lib/requireAdmin";
import Product from "@/app/models/products";
import User from "@/app/models/user";

export async function PUT(request) {
  try {
    const { userId } = await requireUser();
    const body = await readJson(request);
    const productId = objectId(body.productId, "Product");
    const { quantity } = body;
    if (!Number.isInteger(quantity) || quantity < 1) throw new ApiError("Quantity must be at least 1.");
    const product = await Product.findById(productId).lean();
    if (!product || product.stock < quantity) throw new ApiError(`Only ${product?.stock || 0} in stock.`);
    await User.updateOne({ _id: userId, "cart.product": productId }, { $set: { "cart.$.quantity": quantity } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return failure(error);
  }
}
