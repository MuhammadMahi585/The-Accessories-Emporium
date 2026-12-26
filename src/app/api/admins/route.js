import { NextResponse } from "next/server";
import { ApiError, failure, objectId, readJson } from "@/app/lib/api";
import { requireAdmin } from "@/app/lib/requireAdmin";
import User from "@/app/models/user";

export async function GET() {
  try {
    const { userId } = await requireAdmin();
    const admins = await User.find({ type: "admin" }).select("name email createdAt").lean();
    return NextResponse.json({ success: true, admins: admins.map((item) => ({ id: String(item._id), name: item.name, email: item.email, createdAt: item.createdAt, you: String(item._id) === userId })) });
  } catch (error) {
    return failure(error);
  }
}

// Turns an admin into a normal customer. It takes effect on their next click.
export async function DELETE(request) {
  try {
    const { userId } = await requireAdmin();
    const id = objectId((await readJson(request)).id, "Admin");
    if (id === userId) throw new ApiError("You can't remove your own admin access.");
    const changed = await User.findOneAndUpdate({ _id: id, type: "admin" }, { $set: { type: "customer" } });
    if (!changed) throw new ApiError("Admin not found", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    return failure(error);
  }
}
