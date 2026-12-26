"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import { LOGIN } from "@/app/lib/format";
import AuthFrame, { PasswordField, Problem, Submit } from "../AuthFrame";

const main = "flex h-[52px] w-full items-center justify-center rounded-full bg-[var(--sun)] text-lg font-bold";

function ResetPassword() {
  const params = useSearchParams();
  const [token] = useState(() => params.get("token") || "");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  // Takes the secret link out of the address bar and history.
  useEffect(() => {
    if (token) window.history.replaceState(null, "", window.location.pathname);
  }, [token]);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (password !== again) return setError("The two passwords are not the same.");
    setBusy(true);
    setError("");
    try {
      await axios.post("/api/authentication/reset-password", { token, password, confirmPassword: again });
      setDone(true);
    } catch (problem) {
      setError(problem.response?.data?.message || "We couldn't reach the store. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (done) return <AuthFrame kind="usb" tone="#e0242b" title="Password changed" intro="Sign in with your new password."><Link href={LOGIN} className={main}>Sign in</Link></AuthFrame>;
  if (!token) return <AuthFrame kind="usb" tone="#e0242b" title="This link doesn't work" intro="It may be incomplete or already used. Ask for a new one."><Link href="/components/authentication/forgot-password" className={main}>Get a new link</Link></AuthFrame>;
  return (
    <AuthFrame kind="usb" tone="#e0242b" title="Set a new password">
      <form onSubmit={submit} className="flex flex-col gap-5">
        <Problem>{error}</Problem>
        <PasswordField label="New password" name="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters." value={password} onChange={(event) => setPassword(event.target.value)} />
        <PasswordField label="New password again" name="again" autoComplete="new-password" required value={again} onChange={(event) => setAgain(event.target.value)} />
        <Submit busy={busy} busyText="Saving">Save password</Submit>
      </form>
    </AuthFrame>
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<div className="min-h-screen" />}><ResetPassword /></Suspense>;
}
