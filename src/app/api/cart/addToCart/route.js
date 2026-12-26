import { NextResponse } from "next/server";
import { ApiError, failure, objectId, readJson } from "@/app/lib/api";
import { requireUser } from "@/app/lib/requireAdmin";
import Product from "@/app/models/products";
import User from "@/app/models/user";

export async function POST(request) {
  try {
    const { userId } = await requireUser();
    const body = await readJson(request);
    const productId = objectId(body.productId, "Product");
    const { quantity } = body;
    if (!Number.isInteger(quantity) || quantity < 1) throw new ApiError("Quantity must be at least 1.");

    const product = await Product.findById(productId).lean();
    if (!product || product.stock < quantity) return NextResponse.json({ ProductoutOfStock: true });

    const customer = await User.findOne({ _id: userId, "cart.product": productId }).lean();
    if (customer) {
      const line = customer.cart.find((item) => String(item.product) === productId);
      await User.updateOne({ _id: userId, "cart.product": productId }, { $set: { "cart.$.quantity": Math.min((line?.quantity || 0) + quantity, product.stock) } });
    } else {
      await User.findByIdAndUpdate(userId, { $push: { cart: { product: productId, quantity } } });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return failure(error);
  }
}
