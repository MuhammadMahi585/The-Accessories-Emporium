import { NextResponse } from "next/server";
import { failure } from "@/app/lib/api";
import { requireUser } from "@/app/lib/requireAdmin";
import Orders from "@/app/models/orders";
import Product from "@/app/models/products";
import Review from "@/app/models/reviews";

export async function GET() {
  try {
    const user = await requireUser();
    const orders = await Orders.find({ user: user.userId }).sort({ createdAt: -1 }).lean();
    const ids = [...new Set(orders.flatMap((order) => order.items.map((item) => String(item.product))))];
    const products = ids.length ? await Product.find({ _id: { $in: ids } }).select("displayImage images").lean() : [];
    const photos = new Map(products.map((product) => [String(product._id), product.displayImage || product.images?.[0] || ""]));
    const reviewed = new Set((await Review.find({ user: user.userId }).select("product").lean()).map((review) => String(review.product)));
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
        statusDates: order.statusDates || {},
        courier: order.courier,
        trackingNumber: order.trackingNumber,
        createdAt: order.createdAt,
        items: order.items.map((item) => ({
          // Empty once the product has been removed from the shop.
          productId: photos.has(String(item.product)) ? item.product : null,
          photo: photos.get(String(item.product)) || "",
          reviewed: reviewed.has(String(item.product)),
          productName: item.name,
          quantity: item.quantity,
          price: item.priceAtPurchase,
        })),
      })),
    });
  } catch (error) {
    return failure(error);
  }
}
