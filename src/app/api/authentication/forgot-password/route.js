import crypto from "crypto";
import { after, NextResponse } from "next/server";
import dbConnect from "@/app/lib/db";
import { readEmail } from "@/app/lib/account";
import { failure, readJson } from "@/app/lib/api";
import { createMailer } from "@/app/lib/mailer";
import { addressOf, limit } from "@/app/lib/rateLimit";
import { SITE_ADDRESS, STORE_NAME } from "@/app/lib/store";
import User from "@/app/models/user";

export const runtime = "nodejs";

async function sendLink(email) {
  await dbConnect();
  const user = await User.findOne({ email }).select("email").lean();
  if (!user) return;
  // Only the configured address is used. The request's own address could be forged to steal the link.
  if (!SITE_ADDRESS) throw new Error("Set APP_URL so password reset links can be sent.");

  const token = crypto.randomBytes(32).toString("hex");
  const save = (hash, expires) => User.updateOne({ _id: user._id }, { $set: { resetPasswordToken: hash, resetPasswordExpires: expires } });
  await save(crypto.createHash("sha256").update(token).digest("hex"), new Date(Date.now() + 15 * 60 * 1000));

  const link = `${SITE_ADDRESS}/components/authentication/reset-password?token=${token}`;
  try {
    await createMailer().sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: user.email,
      subject: `Reset your ${STORE_NAME} password`,
      text: `We received a request to reset your password. Use this link within 15 minutes: ${link}`,
      html: `<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222;">
        <h2>Reset your password</h2>
        <p>We received a request to reset the password for your ${STORE_NAME} account.</p>
        <p><a href="${link}">Choose a new password</a></p>
        <p>This link works for 15 minutes. If you did not ask for this, you can ignore this email.</p>
      </div>`,
    });
  } catch (error) {
    await save(null, null);
    throw error;
  }
}

export async function POST(request) {
  try {
    const email = readEmail((await readJson(request)).email);
    await limit("forgot-address", addressOf(request), 10, 60);
    await limit("forgot-account", email, 4, 60);
    // Sent after the reply, so neither the answer nor its speed shows whether the account exists.
    after(() => sendLink(email).catch((error) => console.error("Password reset email failed:", error.message)));
    return NextResponse.json({ success: true, message: "If this email has an account, a reset link is on its way. Check your spam folder too." });
  } catch (error) {
    return failure(error);
  }
}
