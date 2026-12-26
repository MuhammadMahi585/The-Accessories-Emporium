import { after, NextResponse } from "next/server";
import { ApiError, charge, failure, objectId, readJson, text } from "@/app/lib/api";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { ORDER_STATUSES } from "@/app/lib/store";
import Orders from "@/app/models/orders";
import Payment from "@/app/models/payment";
import Product from "@/app/models/products";
import { askForReview } from "@/app/lib/askForReview";
import { shopChanged } from "@/app/lib/shopData";

export async function PUT(request) {
  try {
    await requireAdmin();
    const body = await readJson(request);
    const id = objectId(body.orderId, "Order");
    const status = text(body.status, 20);
    if (!ORDER_STATUSES.includes(status)) throw new ApiError("Choose a valid order status.");

    const order = await Orders.findById(id).lean();
    if (!order) throw new ApiError("Order not found", 404);

    const change = { status };
    if (order.status !== status) change.statusDates = { ...order.statusDates, [status]: new Date() };
    if (body.courier !== undefined) change.courier = text(body.courier, 60);
    if (body.trackingNumber !== undefined) change.trackingNumber = text(body.trackingNumber, 60);

    if (body.deliveryCharge !== undefined) change.deliveryCharge = charge(body.deliveryCharge);
    // The rider brings the cash, so the money is in once the order is delivered.
    const cash = order.paymentMethod === "COD" && order.status !== status;
    if (cash) change.paymentStatus = status === "delivered" ? "completed" : status === "cancelled" ? "failed" : "pending";

    const reopening = order.status === "cancelled" && status !== "cancelled";
    const cancelling = order.status !== "cancelled" && status === "cancelled";
    const taken = [];
    const putBack = () => Promise.all(taken.map((item) => Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } })));

    if (reopening) {
      for (const item of order.items) {
        const product = await Product.findOneAndUpdate({ _id: item.product, stock: { $gte: item.quantity } }, { $inc: { stock: -item.quantity } });
        if (!product) {
          await putBack();
          throw new ApiError(`There is not enough stock of ${item.name} to reopen this order.`);
        }
        taken.push(item);
      }
    }
    // Only applies when nobody else changed the order in the meantime, so stock is counted once.
    const updated = await Orders.findOneAndUpdate({ _id: id, status: order.status }, { $set: change }, { returnDocument: "after" });
    if (!updated) {
      await putBack();
      throw new ApiError("This order was just changed by someone else. Refresh and try again.", 409);
    }
    if (cancelling) await Promise.all(order.items.map((item) => Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } })));
    if (cash && order.paymentId) await Payment.findByIdAndUpdate(order.paymentId, { $set: { status: change.paymentStatus } });
    // Asked once, the first time an order is delivered.
    if (status === "delivered" && order.status !== "delivered" && !order.statusDates?.delivered) {
      after(() => askForReview(order).catch((error) => console.error("Review request email failed:", error.message)));
    }
    if (cancelling || reopening) shopChanged();
    return NextResponse.json({ success: true, status: updated.status });
  } catch (error) {
    return failure(error);
  }
}
