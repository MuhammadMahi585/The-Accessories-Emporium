import { NextResponse } from "next/server";
import { readAddress } from "@/app/lib/account";
import { failure } from "@/app/lib/api";
import { requireUser } from "@/app/lib/requireAdmin";
import User from "@/app/models/user";

export async function GET() {
  try {
    const { userId } = await requireUser();
    const user = await User.findById(userId).lean();
    const saved = user?.addresses || [];
    const number = user?.number || "";
    const address = saved.find((item) => item.isDefault) || saved[0];
    return NextResponse.json(address ? { success: true, address: readAddress(address), number } : { success: false, number, error: "No address found" });
  } catch (error) {
    return failure(error);
  }
}
