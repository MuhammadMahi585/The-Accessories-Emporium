import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const DAY = 60 * 60 * 24;

// Signs the visitor in by setting the session cookie.
export async function startSession(user, seconds = DAY) {
  const token = jwt.sign({ userId: String(user._id), type: user.type }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: seconds });
  (await cookies()).set("token", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", maxAge: seconds, path: "/" });
}
