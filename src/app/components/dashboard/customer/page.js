"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import HomePage from "@/app/components/store/HomePage";

export default function CustomerHome() {
  const { auth } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (auth.isLoading) return;
    if (!auth.isAuthenticated) router.replace("/components/authentication/login");
    else if (auth.role !== "customer") router.replace("/components/dashboard/admin");
  }, [auth, router]);

  return <HomePage />;
}
