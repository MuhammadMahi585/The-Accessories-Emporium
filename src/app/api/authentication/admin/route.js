import { NextResponse } from "next/server";
import { failure } from "@/app/lib/api";
import { getUserId } from "@/app/lib/getUserId";
import { startSession } from "@/app/lib/session";

export async function GET() {
  try {
    const user = await getUserId();
    // The role was changed in the database: the cookie follows, and keeps its end time.
    const left = user ? user.expires - Math.floor(Date.now() / 1000) : 0;
    if (user && user.cookieType !== user.type && left > 0) await startSession({ _id: user.userId, type: user.type }, left);
    return NextResponse.json(user ? { isAuthenticated: true, role: user.type } : { isAuthenticated: false });
  } catch (error) {
    return failure(error);
  }
}
