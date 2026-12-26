"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { useAuth } from "@/app/context/AuthContext";
import { homeOf, nextPage } from "@/app/lib/nextPage";
import AuthFrame, { Field, PasswordField, Problem, Submit } from "../AuthFrame";

export default function LoginPage() {
  const { auth, setAuth } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (auth.isAuthenticated) router.replace(auth.role === "admin" ? homeOf("admin") : nextPage(homeOf(auth.role)));
  }, [auth, router]);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await axios.post("/api/authentication/login", { email, password });
      setAuth({ isAuthenticated: true, role: data.user.type, isLoading: false, error: null });
    } catch (problem) {
      setError(problem.response?.data?.message || "We couldn't reach the store. Check your internet and try again.");
      setBusy(false);
    }
  };

  return (
    <AuthFrame title="Sign in">
      <form onSubmit={submit} className="flex flex-col gap-5">
        <Problem>{error}</Problem>
        <Field label="Email" type="email" name="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
        <PasswordField
          name="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)}
          aside={<Link href="/components/authentication/forgot-password" className="underline underline-offset-4">Forgot password?</Link>}
        />
        <Submit busy={busy} busyText="Signing in">Sign in</Submit>
      </form>
      <p className="mt-7 text-center">New here? <Link href="/components/authentication/signup" className="font-semibold underline underline-offset-4">Create an account</Link></p>
    </AuthFrame>
  );
}
