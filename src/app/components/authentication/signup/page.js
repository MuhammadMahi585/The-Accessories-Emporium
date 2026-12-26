"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { useAuth } from "@/app/context/AuthContext";
import { homeOf, nextPage } from "@/app/lib/nextPage";
import { LOGIN } from "@/app/lib/format";
import AuthFrame, { Field, PasswordField, Problem, Submit } from "../AuthFrame";

const blank = { name: "", email: "", number: "", password: "", street: "", city: "", state: "", postalCode: "", country: "Pakistan" };

export default function SignupPage() {
  const { auth, setAuth } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState(blank);
  const [withAddress, setWithAddress] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (auth.isAuthenticated) router.replace(auth.role === "admin" ? homeOf("admin") : nextPage(homeOf(auth.role)));
  }, [auth, router]);

  const bind = (name) => ({ name, value: form[name], onChange: (event) => setForm((current) => ({ ...current, [name]: event.target.value })) });

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { name, email, number, password } = form;
      await axios.post("/api/authentication/signup", withAddress ? form : { name, email, number, password });
    } catch (problem) {
      setError(problem.response?.data?.message || "We couldn't reach the store. Check your internet and try again.");
      setBusy(false);
      return;
    }
    // The account exists now, so go straight in without asking for the password again.
    try {
      const { data } = await axios.post("/api/authentication/login", { email: form.email, password: form.password });
      setAuth({ isAuthenticated: true, role: data.user.type, isLoading: false, error: null });
    } catch {
      router.replace(LOGIN);
    }
  };

  return (
    <AuthFrame kind="keyboard" tone="#ff8a3d" title="Create your account">
      <form onSubmit={submit} className="flex flex-col gap-5">
        <Problem>{error}</Problem>
        <Field label="Full name" autoComplete="name" required maxLength={80} {...bind("name")} />
        <Field label="Email" type="email" autoComplete="email" required maxLength={254} {...bind("email")} />
        <Field label="Phone" type="tel" autoComplete="tel" required maxLength={20} placeholder="03001234567" hint="We call this number about your delivery." {...bind("number")} />
        <PasswordField autoComplete="new-password" required minLength={8} hint="At least 8 characters." {...bind("password")} />

        <label className="flex min-h-11 items-center gap-3 font-semibold">
          <input type="checkbox" checked={withAddress} onChange={(event) => setWithAddress(event.target.checked)} className="h-5 w-5 accent-[var(--ink)]" />
          Save my delivery address now
        </label>
        {withAddress && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Street" autoComplete="street-address" required maxLength={200} className="sm:col-span-2" {...bind("street")} />
            <Field label="City" autoComplete="address-level2" required maxLength={80} {...bind("city")} />
            <Field label="Province" autoComplete="address-level1" maxLength={80} {...bind("state")} />
            <Field label="Postal code" autoComplete="postal-code" inputMode="numeric" maxLength={20} {...bind("postalCode")} />
            <Field label="Country" autoComplete="country-name" required maxLength={60} {...bind("country")} />
          </div>
        )}
        <Submit busy={busy} busyText="Creating your account">Create account</Submit>
      </form>
      <p className="mt-7 text-center">Already have an account? <Link href={LOGIN} className="font-semibold underline underline-offset-4">Sign in</Link></p>
    </AuthFrame>
  );
}
