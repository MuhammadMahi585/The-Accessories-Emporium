"use client";
import { useState } from "react";
import Link from "next/link";
import axios from "axios";
import { LOGIN } from "@/app/lib/format";
import AuthFrame, { Field, Problem, Submit } from "../AuthFrame";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await axios.post("/api/authentication/forgot-password", { email });
      setSent(true);
    } catch (problem) {
      setError(problem.response?.data?.message || "We couldn't reach the store. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  };

  const back = <p className="mt-7 text-center"><Link href={LOGIN} className="font-semibold underline underline-offset-4">Back to sign in</Link></p>;
  if (sent) {
    return (
      <AuthFrame kind="usb" tone="#e0242b" title="Check your email" intro={`If ${email} has an account, a link to set a new password is on its way.`}>
        <p>Nothing after a few minutes? Look in your spam folder, or check the address for typing mistakes.</p>
        <button type="button" onClick={() => setSent(false)} className="mt-5 h-[52px] w-full rounded-full border border-[var(--ink)] font-bold">Use a different email</button>
        {back}
      </AuthFrame>
    );
  }
  return (
    <AuthFrame kind="usb" tone="#e0242b" title="Forgot your password?" intro="Enter your email and we'll send a link to set a new one.">
      <form onSubmit={submit} className="flex flex-col gap-5">
        <Problem>{error}</Problem>
        <Field label="Email" type="email" name="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
        <Submit busy={busy} busyText="Sending">Send the link</Submit>
      </form>
      {back}
    </AuthFrame>
  );
}
