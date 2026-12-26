import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/app/lib/db";
import { newPassword, PASSWORD_ROUNDS, readAddress, readEmail, readPhone } from "@/app/lib/account";
import { ApiError, failure, readJson, text } from "@/app/lib/api";
import { addressOf, limit } from "@/app/lib/rateLimit";
import User from "@/app/models/user";

export async function POST(request) {
  try {
    const body = await readJson(request);
    const name = text(body.name, 80);
    if (!name) throw new ApiError("Enter your name.");
    const email = readEmail(body.email);
    const password = newPassword(body.password);
    const number = readPhone(body.number);
    const address = readAddress(body);
    await limit("signup", addressOf(request), 10, 60);

    await dbConnect();
    if (await User.exists({ email })) throw new ApiError("Email already registered", 409);

    // The account type is never taken from the request: everyone who signs up is a customer.
    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, PASSWORD_ROUNDS),
      type: "customer",
      number,
      addresses: address.street && address.city ? [{ ...address, isDefault: true }] : [],
    });
    return NextResponse.json({ success: true, name: user.name, email: user.email }, { status: 201 });
  } catch (error) {
    return failure(error.code === 11000 ? new ApiError("Email already registered", 409) : error);
  }
}
