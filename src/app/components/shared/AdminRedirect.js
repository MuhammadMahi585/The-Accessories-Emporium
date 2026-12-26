"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";

// Admins go straight to their dashboard.
export default function AdminRedirect() {
  const { auth } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (auth.role === "admin") router.replace("/components/dashboard/admin");
  }, [auth.role, router]);
  return null;
}
