import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/app/lib/db";
import { readEmail } from "@/app/lib/account";
import { ApiError, failure, readJson } from "@/app/lib/api";
import { addressOf, limit } from "@/app/lib/rateLimit";
import { startSession } from "@/app/lib/session";
import User from "@/app/models/user";

// Compared when the email is unknown, so both answers take the same time.
const DECOY = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO7ZBfAtYQnN9Vd1y3Y5qkRrPz1l4bO9K";

export async function POST(request) {
  try {
    const body = await readJson(request);
    const email = readEmail(body.email);
    if (typeof body.password !== "string" || !body.password || body.password.length > 200) throw new ApiError("Email and password are required");

    const address = addressOf(request);
    await limit("login-address", address, 30, 15);
    await limit("login-pair", `${email}|${address}`, 10, 15);
    await limit("login-account", email, 50, 60);

    await dbConnect();
    const user = await User.findOne({ email });
    const matches = await bcrypt.compare(body.password, user?.password || DECOY);
    if (!user || !matches) throw new ApiError("Invalid credentials", 401);

    await startSession(user);
    return NextResponse.json({ message: "Login successful", user: { name: user.name, email: user.email, type: user.type } });
  } catch (error) {
    return failure(error);
  }
}
