import { NextResponse } from "next/server";
import { ApiError } from "./api";
import { getUserId } from "./getUserId";

// Returns a 401 response when the caller is not an admin, otherwise null.
export async function denyUnlessAdmin() {
  const user = await getUserId();
  return user?.type === "admin" ? null : NextResponse.json({ success: false, error: "Admin access only", message: "Admin access only" }, { status: 401 });
}

export async function requireUser() {
  const user = await getUserId();
  if (!user) throw new ApiError("Sign in to continue.", 401);
  return user;
}

export async function requireAdmin() {
  const user = await getUserId();
  if (user?.type !== "admin") throw new ApiError("Admin access only", 401);
  return user;
}
