import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import dbConnect from "@/app/lib/db";
import { newPassword, PASSWORD_ROUNDS } from "@/app/lib/account";
import { ApiError, failure, readJson, text } from "@/app/lib/api";
import { addressOf, limit } from "@/app/lib/rateLimit";
import User from "@/app/models/user";

export async function POST(request) {
  try {
    const body = await readJson(request);
    const token = text(body.token, 100);
    if (!token) throw new ApiError("Reset token is invalid or has expired");
    const password = newPassword(body.password);
    if (password !== body.confirmPassword) throw new ApiError("Passwords do not match");
    await limit("reset", addressOf(request), 20, 60);

    await dbConnect();
    const hash = await bcrypt.hash(password, PASSWORD_ROUNDS);
    // Found and used up in one step, so a link works only once.
    const user = await User.findOneAndUpdate(
      { resetPasswordToken: crypto.createHash("sha256").update(token).digest("hex"), resetPasswordExpires: { $gt: new Date() } },
      { $set: { password: hash, passwordChangedAt: new Date(), resetPasswordToken: null, resetPasswordExpires: null } }
    );
    if (!user) throw new ApiError("Reset token is invalid or has expired");
    return NextResponse.json({ success: true, message: "Password has been reset successfully" });
  } catch (error) {
    return failure(error);
  }
}
