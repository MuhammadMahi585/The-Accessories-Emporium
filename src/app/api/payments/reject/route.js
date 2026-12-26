import { NextResponse } from "next/server";
import { ApiError, failure, objectId, readJson, text } from "@/app/lib/api";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Payment from "@/app/models/payment";
import User from "@/app/models/user";

export async function PUT(request) {
  try {
    await requireAdmin();
    const body = await readJson(request);
    const id = objectId(body.paymentId, "Payment");
    const payment = await Payment.findOneAndUpdate(
      { _id: id, reviewStatus: "pending" },
      { $set: { status: "failed", reviewStatus: "rejected", reviewedAt: new Date(), reviewNote: text(body.reviewNote, 300) || "Not accepted by the store" } }
    );
    if (!payment) {
      if (await Payment.exists({ _id: id })) throw new ApiError("This payment has already been reviewed");
      throw new ApiError("Payment not found", 404);
    }
    await User.findByIdAndUpdate(payment.user, { $set: { cart: payment.cartSnapshot.map((item) => ({ product: item.product, quantity: item.quantity })) } });
    return NextResponse.json({ success: true, message: "Payment rejected and cart restored" });
  } catch (error) {
    return failure(error);
  }
}
