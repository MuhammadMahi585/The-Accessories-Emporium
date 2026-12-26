import { NextResponse } from "next/server";
import { failure } from "@/app/lib/api";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Orders from "@/app/models/orders";
import "@/app/models/user";

export async function GET() {
  try {
    await requireAdmin();
    const orders = await Orders.find().sort({ createdAt: -1 }).populate("user", "name email number");
    return NextResponse.json({
      success: true,
      orders: orders.map((order) => ({
        orderId: order._id,
        totalAmount: order.totalAmount,
        deliveryCharge: order.deliveryCharge ?? null,
        couponCode: order.couponCode,
        couponDiscount: order.couponDiscount,
        shippingAddress: order.shippingAddress,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        paymentRef: order.paymentRef,
        paymentProofUrl: order.paymentProofUrl,
        paymentReviewedAt: order.paymentReviewedAt,
        status: order.status,
        courier: order.courier,
        trackingNumber: order.trackingNumber,
        createdAt: order.createdAt,
        user: { id: order.user?._id, name: order.user?.name, email: order.user?.email, number: order.user?.number },
        items: order.items.map((item) => ({ productId: item.product, productName: item.name, quantity: item.quantity, price: item.priceAtPurchase })),
      })),
    });
  } catch (error) {
    return failure(error);
  }
}
