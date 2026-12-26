import { NextResponse } from "next/server";
import { ApiError, charge, failure, objectId, readJson } from "@/app/lib/api";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Orders from "@/app/models/orders";
import Payment from "@/app/models/payment";
import Product from "@/app/models/products";
import User from "@/app/models/user";
import { shopChanged } from "@/app/lib/shopData";

// Undoing must not be lost to the same short connection problem that caused it.
async function surely(work) {
  for (let turn = 0; ; turn += 1) {
    try {
      return await work();
    } catch (error) {
      if (turn === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, 300 * 2 ** turn));
    }
  }
}

export async function PUT(request) {
  try {
    await requireAdmin();
    const body = await readJson(request);
    const id = objectId(body.paymentId, "Payment");
    const deliveryCharge = charge(body.deliveryCharge);
    if (deliveryCharge === null && (await Payment.exists({ _id: id, method: "COD" }))) throw new ApiError("Enter the delivery charge the customer agreed to. Use 0 for free delivery.");

    // Claiming the payment first means a double click cannot create two orders.
    const payment = await Payment.findOneAndUpdate(
      { _id: id, reviewStatus: "pending" },
      { $set: { reviewStatus: "approved", reviewedAt: new Date(), reviewNote: "Approved by admin" } }
    );
    if (!payment) {
      if (await Payment.exists({ _id: id })) throw new ApiError("This payment has already been reviewed");
      throw new ApiError("Payment not found", 404);
    }

    const taken = [];
    const putBack = () => Promise.all(taken.map((item) => surely(() => Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } }))));
    // Until the order exists, any failure puts the payment back in the list so it can be approved again.
    const undo = () => Promise.allSettled([putBack(), surely(() => Payment.findByIdAndUpdate(id, { $set: { reviewStatus: "pending", reviewNote: "" } }))]);

    for (const item of payment.cartSnapshot) {
      // Checks and lowers the stock in one step, so two orders cannot take the last one.
      let product;
      try {
        product = await Product.findOneAndUpdate({ _id: item.product, stock: { $gte: item.quantity } }, { $inc: { stock: -item.quantity } });
      } catch (error) {
        await undo();
        throw error;
      }
      if (product) {
        taken.push(item);
        continue;
      }
      await putBack();
      await Payment.findByIdAndUpdate(id, { $set: { status: "failed", reviewStatus: "rejected", reviewNote: "Stock changed before approval" } });
      await User.findByIdAndUpdate(payment.user, { $set: { cart: payment.cartSnapshot.map((line) => ({ product: line.product, quantity: line.quantity })) } });
      throw new ApiError(`${item.name} could not be approved because stock changed. ${payment.method === "COD" ? "Tell the customer; nothing has been paid." : "The customer has paid, so contact them about a refund."}`);
    }

    const items = payment.cartSnapshot.map((item) => ({ product: item.product, name: item.name, priceAtPurchase: item.priceAtPurchase, quantity: item.quantity }));
    const itemsTotal = items.reduce((sum, item) => sum + item.priceAtPurchase * item.quantity, 0);
    let order;
    try {
      order = await Orders.create({
        user: payment.user,
        items,
        shippingAddress: payment.shippingAddress,
        couponCode: payment.couponCode || "",
        couponDiscount: payment.couponDiscount || 0,
        totalAmount: itemsTotal - (payment.couponDiscount || 0),
        paymentMethod: payment.method,
        // Cash is only received when the order is delivered.
        paymentStatus: payment.method === "COD" ? "pending" : "completed",
        deliveryCharge,
        paymentRef: payment.paymentRef,
        paymentProofUrl: payment.paymentProofUrl,
        paymentReviewedAt: new Date(),
        paymentId: payment._id,
        status: "processing",
        statusDates: { processing: new Date() },
      });
    } catch (error) {
      await undo();
      throw error;
    }

    shopChanged();
    await User.findByIdAndUpdate(payment.user, { $push: { orders: order._id } });
    await Payment.findByIdAndUpdate(id, { $set: { order: order._id, status: order.paymentStatus } });
    return NextResponse.json({ success: true, message: "Order created", orderId: order._id });
  } catch (error) {
    return failure(error);
  }
}
