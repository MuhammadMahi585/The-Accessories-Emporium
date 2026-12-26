import { failure } from "@/app/lib/api";
import { requireUser } from "@/app/lib/requireAdmin";
import "@/app/models/orders";
import Payment from "@/app/models/payment";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const user = await requireUser();
    const payments = await Payment.find({ user: user.userId })
      .sort({ createdAt: -1 })
      .populate("order", "_id status totalAmount createdAt");

    const formattedPayments = payments.map((payment) => ({
      paymentId: payment._id,
      method: payment.method,
      amount: payment.amount,
      status: payment.status,
      reviewStatus: payment.reviewStatus,
      paymentRef: payment.paymentRef,
      paymentProofUrl: payment.paymentProofUrl,
      gatewayDetails: payment.gatewayDetails,
      reviewNote: payment.reviewNote,
      reviewedAt: payment.reviewedAt,
      createdAt: payment.createdAt,
      order: payment.order
        ? {
            orderId: payment.order._id,
            status: payment.order.status,
            totalAmount: payment.order.totalAmount,
            createdAt: payment.order.createdAt,
          }
        : null,
    }));

    return NextResponse.json({ success: true, payments: formattedPayments });
  } catch (error) {
    return failure(error);
  }
}