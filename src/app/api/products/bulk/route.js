import { NextResponse } from "next/server";
import { ApiError, failure, objectId, readJson } from "@/app/lib/api";
import { readProduct } from "@/app/lib/productInput";
import { MAX_ROWS } from "@/app/lib/productSheet";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Product from "@/app/models/products";
import { shopChanged } from "@/app/lib/shopData";

// Changes the price and stock of many products at once. Every line is checked before any is saved.
export async function PUT(request) {
  try {
    await requireAdmin();
    const { changes } = await readJson(request);
    if (!Array.isArray(changes) || !changes.length || changes.length > MAX_ROWS) throw new ApiError(`Send 1 to ${MAX_ROWS} products at a time.`);
    const updates = changes.map((item) => {
      const id = objectId(item?.id, "Product");
      const change = readProduct({ price: item.price, stock: item.stock }, { partial: true });
      if (!Object.keys(change).length || change.price === 0) throw new ApiError("Each product needs a price above 0 or a quantity.");
      return { updateOne: { filter: { _id: id }, update: { $set: change } } };
    });
    const { matchedCount } = await Product.bulkWrite(updates, { ordered: false });
    shopChanged();
    return NextResponse.json({ success: true, updated: matchedCount });
  } catch (error) {
    return failure(error);
  }
}
