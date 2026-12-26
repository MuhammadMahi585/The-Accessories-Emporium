import { NextResponse } from "next/server";
import { failure, objectId, readJson } from "@/app/lib/api";
import { requireUser } from "@/app/lib/requireAdmin";
import User from "@/app/models/user";

export async function DELETE(request) {
  try {
    const { userId } = await requireUser();
    const product = objectId((await readJson(request)).itemId);
    await User.updateOne({ _id: userId }, { $pull: { cart: { product } } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return failure(error);
  }
}
