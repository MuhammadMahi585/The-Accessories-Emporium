"use client";
import { usePathname } from "next/navigation";
import StoreHeader from "./StoreHeader";
import StoreFooter from "./StoreFooter";
import StoreAssistant from "../shared/StoreAssistant";

export default function StoreShell({ children }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col">
      <StoreHeader />
      <main className="flex-grow overflow-x-clip">{children}</main>
      <StoreFooter />
      {!pathname.startsWith("/components/authentication") && <StoreAssistant />}
    </div>
  );
}
