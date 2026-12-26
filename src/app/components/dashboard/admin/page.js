"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { FiBarChart2, FiBox, FiExternalLink, FiLogOut, FiShield, FiShoppingBag, FiTag, FiUsers } from "react-icons/fi";
import { useAuth } from "@/app/context/AuthContext";
import { LOGIN } from "@/app/lib/format";
import { STORE_NAME } from "@/app/lib/store";
import AdminsPanel from "../../admin/AdminsPanel";
import AnalyticsPanel from "../../admin/AnalyticsPanel";
import OffersPanel from "../../admin/OffersPanel";
import OrdersPanel from "../../admin/OrdersPanel";
import ProductsPanel from "../../admin/ProductsPanel";
import VisitorsPanel from "../../admin/VisitorsPanel";

const TABS = [
  ["analytics", "Overview", FiBarChart2],
  ["visitors", "Visitors", FiUsers],
  ["orders", "Orders", FiShoppingBag],
  ["products", "Products", FiBox],
  ["offers", "Offers", FiTag],
  ["security", "Admins", FiShield],
];
const tabHref = (id) => `/components/dashboard/admin?tab=${id}`;

function Admin() {
  const { auth, setAuth } = useAuth();
  const router = useRouter();
  const wanted = useSearchParams().get("tab");
  // Older links used a separate page for adding products.
  const tab = wanted === "add-product" ? "products" : TABS.some(([id]) => id === wanted) ? wanted : "analytics";
  const [data, setData] = useState({ orders: null, products: null, payments: [] });
  const [failed, setFailed] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const isAdmin = auth.isAuthenticated && auth.role === "admin";

  const load = useCallback(async () => {
    try {
      const [orders, products, payments] = await Promise.all([axios.get("/api/orders/getAllOrders"), axios.get("/api/products"), axios.get("/api/payments/getPending")]);
      setData({ orders: orders.data.orders, products: products.data.data, payments: payments.data.payments || [] });
      setFailed(false);
    } catch (problem) {
      if ([401, 403].includes(problem.response?.status)) return window.location.replace(LOGIN);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (auth.isLoading) return;
    if (!auth.isAuthenticated) router.replace(LOGIN);
    else if (auth.role !== "admin") router.replace("/");
  }, [auth, router]);
  // Fresh figures every time a section opens.
  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, tab, load]);

  // On phones the tab row scrolls, so the open section is always brought into view.
  useEffect(() => {
    const link = document.querySelector(".admin nav [aria-current]");
    link?.parentElement.scrollTo({ left: link.offsetLeft - 60 });
  }, [tab, isAdmin]);

  const logout = async () => {
    try {
      await axios.post("/api/authentication/logout");
      setAuth({ isAuthenticated: false, role: null, isLoading: false, error: null });
      window.location.replace(LOGIN);
    } catch {
      setLogoutError(true);
    }
  };

  if (!isAdmin) return <div role="status" className="flex min-h-screen items-center justify-center bg-[#0c0c0d] font-semibold text-white">Opening the admin area</div>;

  const title = TABS.find(([id]) => id === tab)[1];
  const side = "flex h-11 items-center gap-3 rounded-full px-4 font-semibold text-white/85 hover:bg-white/10 hover:text-white";
  return (
    <div className="admin min-h-screen bg-[#f3f3f1] lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="sticky top-0 z-40 bg-[#0c0c0d] text-white lg:flex lg:h-screen lg:flex-col lg:overflow-y-auto lg:px-4 lg:py-7">
        <div className="flex items-center justify-between px-4 pt-3 lg:px-3 lg:pt-0">
          <p className="display text-2xl font-black">{STORE_NAME}</p>
          <div className="flex lg:hidden">
            <Link href="/shop" aria-label="Open the shop" className="flex h-11 w-11 items-center justify-center text-xl"><FiExternalLink /></Link>
            <button type="button" aria-label="Log out" onClick={logout} className="flex h-11 w-11 items-center justify-center text-xl"><FiLogOut /></button>
          </div>
        </div>
        <nav aria-label="Admin" className="no-scrollbar relative flex gap-1 overflow-x-auto px-3 pb-3 pt-1 lg:mt-9 lg:flex-col lg:p-0">
          {TABS.map(([id, label, Icon]) => (
            <Link key={id} href={tabHref(id)} aria-current={tab === id ? "page" : undefined} className={`flex h-11 shrink-0 items-center gap-2.5 rounded-full px-4 font-semibold transition-colors lg:h-12 lg:gap-3 ${tab === id ? "bg-[var(--sun)] text-[#111]" : "text-white/85 hover:bg-white/10 hover:text-white"}`}>
              <Icon aria-hidden="true" className="text-lg" />{label}
              {id === "orders" && data.payments.length > 0 && <span aria-label={`${data.payments.length} new orders to check`} className="ml-auto flex h-6 min-w-6 items-center justify-center rounded-full bg-[#c4161c] px-1.5 text-sm font-bold text-white">{data.payments.length}</span>}
            </Link>
          ))}
        </nav>
        <div className="mt-auto hidden flex-col gap-1 pt-8 lg:flex">
          <Link href="/shop" className={side}><FiExternalLink aria-hidden="true" className="text-lg" />Open the shop</Link>
          <button type="button" onClick={logout} className={side}><FiLogOut aria-hidden="true" className="text-lg" />Log out</button>
        </div>
      </aside>

      <main className="min-w-0 px-4 py-6 sm:px-7 lg:px-9 lg:py-9">
        <div className="mx-auto max-w-[1500px]">
          <h1 className={["analytics", "visitors"].includes(tab) ? "sr-only" : "display mb-6 text-4xl sm:text-5xl"}>{title}</h1>
          {logoutError && <p role="alert" className="mb-5 font-semibold text-[var(--sale)]">You are still logged in. Please try again.</p>}
          {failed && !["analytics", "visitors"].includes(tab) && (
            <p role="alert" className="mb-5 flex flex-wrap items-center gap-x-4 rounded-2xl bg-white p-5 font-semibold">The latest data didn't load.<button type="button" onClick={load} className="h-11 underline underline-offset-4">Try again</button></p>
          )}
          {tab === "analytics" && <AnalyticsPanel orders={data.orders} products={data.products} pendingPayments={data.payments} failed={failed} onRetry={load} onOpen={(id) => router.push(tabHref(id))} />}
          {tab === "visitors" && <VisitorsPanel products={data.products} />}
          {tab === "orders" && <OrdersPanel orders={data.orders} payments={data.payments} reload={load} />}
          {tab === "products" && <ProductsPanel products={data.products} reload={load} startAdding={wanted === "add-product"} />}
          {tab === "offers" && <OffersPanel />}
          {tab === "security" && <AdminsPanel />}
        </div>
      </main>
    </div>
  );
}

export default function AdminDashboard() {
  return <Suspense fallback={<div className="min-h-screen bg-[#0c0c0d]" />}><Admin /></Suspense>;
}
