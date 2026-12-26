import { NextResponse } from "next/server";
import { failure, text } from "@/app/lib/api";
import { getLiveOffers } from "@/app/lib/liveOffers";
import { quoteCart } from "@/app/lib/pricing";
import { requireUser } from "@/app/lib/requireAdmin";
import "@/app/models/products";
import User from "@/app/models/user";

export async function GET(request) {
  try {
    const { userId } = await requireUser();
    const code = text(new URL(request.url).searchParams.get("code"), 24);
    const customer = await User.findById(userId).populate("cart.product").lean();
    const { lines, ...totals } = quoteCart(customer?.cart || [], await getLiveOffers(), code);
    return NextResponse.json(lines.length ? { success: true, cartProducts: lines, totals } : { isCartEmpty: true });
  } catch (error) {
    return failure(error);
  }
}
