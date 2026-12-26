import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import dbConnect from "./db";
import User from "@/app/models/user";

// Who is signed in. The role always comes from the database, so removing an admin or
// changing a password takes effect at once instead of when the cookie runs out.
export async function getUserId() {
  const token = (await cookies()).get("token")?.value;
  if (!token) return null;

  let session;
  try {
    session = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
  if (!/^[a-f\d]{24}$/i.test(String(session.userId))) return null;

  await dbConnect();
  const user = await User.findById(session.userId).select("type passwordChangedAt").lean();
  if (!user) return null;
  if (user.passwordChangedAt && session.iat * 1000 < new Date(user.passwordChangedAt).getTime() - 1000) return null;
  return { userId: String(user._id), type: user.type, cookieType: session.type, expires: session.exp };
}
