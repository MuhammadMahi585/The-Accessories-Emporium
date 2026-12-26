import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { newPassword, PASSWORD_ROUNDS, readAddress, readPhone } from "@/app/lib/account";
import { ApiError, failure, readJson, text } from "@/app/lib/api";
import { limit } from "@/app/lib/rateLimit";
import { requireUser } from "@/app/lib/requireAdmin";
import { startSession } from "@/app/lib/session";
import User from "@/app/models/user";

export async function GET() {
  try {
    const { userId } = await requireUser();
    const user = await User.findById(userId).lean();
    // Listed one by one so the password hash can never slip into the reply.
    return NextResponse.json({
      success: true,
      user: { name: user.name, email: user.email, type: user.type, number: user.number, addresses: user.addresses || [], createdAt: user.createdAt },
    });
  } catch (error) {
    return failure(error);
  }
}

// Saves the name, phone and delivery addresses.
export async function PUT(request) {
  try {
    const { userId } = await requireUser();
    const body = await readJson(request);
    const change = {};
    if (body.name !== undefined) {
      change.name = text(body.name, 80);
      if (!change.name) throw new ApiError("Enter your name.");
    }
    if (body.number !== undefined) change.number = readPhone(body.number);
    if (body.addresses !== undefined) {
      if (!Array.isArray(body.addresses) || body.addresses.length > 5) throw new ApiError("You can save up to 5 addresses.");
      const main = Math.max(0, body.addresses.findIndex((item) => item?.isDefault));
      change.addresses = body.addresses.map((item, index) => {
        const address = readAddress(item || {});
        if (!address.street || !address.city) throw new ApiError("Each address needs a street and a city.");
        return { ...address, isDefault: index === main };
      });
    }
    await User.findByIdAndUpdate(userId, { $set: change }, { runValidators: true });
    return NextResponse.json({ success: true });
  } catch (error) {
    return failure(error);
  }
}

// Changes the password. Every other device is signed out.
export async function POST(request) {
  try {
    const { userId, type } = await requireUser();
    const body = await readJson(request);
    const password = newPassword(body.password);
    if (typeof body.current !== "string") throw new ApiError("Enter your current password.");
    await limit("change-password", userId, 10, 60);
    const user = await User.findById(userId);
    if (!(await bcrypt.compare(body.current, user.password))) throw new ApiError("Your current password is not correct.");

    const hash = await bcrypt.hash(password, PASSWORD_ROUNDS);
    await User.updateOne({ _id: userId }, { $set: { password: hash, passwordChangedAt: new Date(), resetPasswordToken: null, resetPasswordExpires: null } });
    await startSession({ _id: userId, type });
    return NextResponse.json({ success: true });
  } catch (error) {
    return failure(error);
  }
}
