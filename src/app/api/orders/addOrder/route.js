import { NextResponse } from "next/server";

// Orders are created when an admin approves a payment, never directly.
export async function POST() {
  return NextResponse.json({ success: false, message: "Place the order from your cart." }, { status: 400 });
}
