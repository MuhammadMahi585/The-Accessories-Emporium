"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import axios from "axios";
import { FiChevronDown, FiHeart, FiMenu, FiShoppingCart, FiUser, FiX } from "react-icons/fi";
import { useAuth } from "@/app/context/AuthContext";
import { useStore } from "@/app/context/StoreContext";
import BrandLogo from "@/app/components/shared/BrandLogo";
import { LOGIN, SHOP, shopHref } from "@/app/lib/format";
import CategoryMenu from "./CategoryMenu";
import HeaderSearch from "./HeaderSearch";

const CART = "/components/customerComponents/cart";
const ORDERS = "/components/customerComponents/order";
const account = [["Orders", ORDERS], ["Payments", "/components/customerComponents/payment"], ["Profile", "/components/customerComponents/profile"]];

export default function StoreHeader() {
  const pathname = usePathname();
  const { auth, setAuth } = useAuth();
  const { cartCount, wishlist, notify } = useStore();
  const [menu, setMenu] = useState("");
  const header = useRef(null);
  const signedIn = auth.isAuthenticated;

  useEffect(() => setMenu(""), [pathname]);
  // A click outside or the Escape key closes whatever is open.
  useEffect(() => {
    if (!menu) return;
    const outside = (event) => !header.current?.contains(event.target) && setMenu("");
    const escape = (event) => event.key === "Escape" && setMenu("");
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);

  const toggle = (name) => setMenu(menu === name ? "" : name);

  const logout = async () => {
    try {
      await axios.post("/api/authentication/logout");
      setAuth({ isAuthenticated: false, role: null, isLoading: false, error: null });
      window.location.replace("/");
    } catch {
      notify("You are still signed in. Please try again.");
    }
  };

  const icon = "relative flex h-12 min-w-12 items-center justify-center gap-2 rounded-full px-3 text-[1.35rem] hover:bg-white/12";
  const word = "hidden text-base font-semibold xl:inline";
  const line = "flex min-h-12 items-center rounded-xl px-3 font-semibold hover:bg-white/12";
  const main = (href, label, extra = "") => <Link href={href} aria-current={pathname === href ? "page" : undefined} className={`flex h-12 items-center whitespace-nowrap rounded-full px-4 font-semibold hover:bg-white/12 ${extra}`}>{label}</Link>;

  return (
    <header ref={header} className="store-header sticky top-0 z-50 bg-[#0c0c0d] text-white">
      <div className="section-shell flex flex-wrap items-center gap-x-1 gap-y-2 max-[359px]:gap-x-0 py-2.5 lg:h-[76px] lg:flex-nowrap lg:py-0">
        <button type="button" aria-label="All categories" aria-expanded={menu === "shop"} onClick={() => toggle("shop")} className={`${icon} -ml-3 lg:hidden`}>{menu === "shop" ? <FiX /> : <FiMenu />}</button>
        <Link href="/" className="mr-auto rounded-lg max-[359px]:-ml-1 lg:mr-5"><BrandLogo /></Link>
        <nav aria-label="Main" className="hidden items-center lg:flex">
          <button type="button" aria-expanded={menu === "shop"} onClick={() => toggle("shop")} className={`flex h-12 items-center gap-2 whitespace-nowrap rounded-full px-4 font-semibold ${menu === "shop" ? "bg-white text-[#111]" : "bg-white/12 hover:bg-white/20"}`}><FiMenu aria-hidden="true" className="text-xl" />All categories<FiChevronDown aria-hidden="true" className={`transition-transform ${menu === "shop" ? "rotate-180" : ""}`} /></button>
          {main(SHOP, "Shop all", "ml-1 max-xl:hidden")}
          {main(shopHref({ sale: "1" }), "On sale", "text-[var(--sun)]")}
        </nav>
        <HeaderSearch className="order-last w-full lg:order-none lg:mx-4 lg:w-auto lg:min-w-0 lg:flex-1" />

        <Link href="/components/customerComponents/wishlist" aria-label={`Wishlist, ${wishlist.length} saved`} className={`${icon} max-[359px]:hidden`}>
          <FiHeart aria-hidden="true" className={wishlist.length ? "fill-[var(--sun)] text-[var(--sun)]" : ""} /><span className={word}>Saved</span>
        </Link>
        {signedIn ? (
          <div className="relative">
            <button type="button" aria-label="Your account" aria-expanded={menu === "account"} onClick={() => toggle("account")} className={icon}><FiUser aria-hidden="true" /><span className={word}>Account</span></button>
            {menu === "account" && (
              <div className="absolute right-0 top-14 w-52 rounded-2xl bg-[#1d1d20] p-2 shadow-2xl">
                {account.map(([label, href]) => <Link key={href} href={href} className={line}>{label}</Link>)}
                <button type="button" onClick={logout} className={`${line} w-full`}>Sign out</button>
              </div>
            )}
          </div>
        ) : <Link href={LOGIN} aria-label="Sign in" className={icon}><FiUser aria-hidden="true" /><span className={word}>Sign in</span></Link>}
        <Link href={signedIn ? CART : `${LOGIN}?next=${CART}`} data-cart-icon aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`} className="flex h-12 items-center gap-2 rounded-full bg-[var(--sun)] px-4 text-[1.35rem] font-bold text-[#111] max-[359px]:px-3 hover:bg-white sm:ml-1">
          <FiShoppingCart aria-hidden="true" /><span className="text-base tabular-nums">{cartCount}</span>
        </Link>
      </div>

      {menu === "shop" && <CategoryMenu signedIn={signedIn} onClose={() => setMenu("")} />}
    </header>
  );
}
