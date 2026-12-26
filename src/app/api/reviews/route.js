import { NextResponse } from "next/server";
import { failure, objectId, readJson, text } from "@/app/lib/api";
import dbConnect from "@/app/lib/db";
import { getUserId } from "@/app/lib/getUserId";
import Orders from "@/app/models/orders";
import Review from "@/app/models/reviews";
import User from "@/app/models/user";
import { shopChanged } from "@/app/lib/shopData";

const fail = (error, status = 400) => NextResponse.json({ success: false, error }, { status });

// Only customers who received the product can review it. Posting again replaces their review.
export async function POST(request) {
  try {
    const session = await getUserId();
    if (!session) return fail("Sign in to write a review.", 401);
    const { productId, rating, comment = "" } = await readJson(request);
    const stars = Number(rating);
    objectId(productId, "Product");
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) return fail("Choose 1 to 5 stars.");

    await dbConnect();
    if (!(await Orders.exists({ user: session.userId, status: "delivered", "items.product": productId }))) {
      return fail("You can review this once your order for it has been delivered.", 403);
    }
    const user = await User.findById(session.userId).select("name").lean();
    await Review.findOneAndUpdate(
      { product: productId, user: session.userId },
      { rating: stars, comment: text(comment, 600), name: (user?.name || "Customer").split(" ")[0] },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    shopChanged();
    return NextResponse.json({ success: true });
  } catch (error) {
    return failure(error);
  }
}
