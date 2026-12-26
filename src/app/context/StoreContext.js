"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { useAuth } from "./AuthContext";
import { flyToCart } from "@/app/lib/flyToCart";
import { LOGIN } from "@/app/lib/format";

const StoreContext = createContext(null);
const WISHLIST = "mb_wishlist";
const RECENT = "mb_recent";

const read = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

export function StoreProvider({ children }) {
  const { auth } = useAuth();
  const [cartCount, setCartCount] = useState(0);
  const [wishlist, setWishlist] = useState([]);
  const [recent, setRecent] = useState([]);
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const isCustomer = auth.isAuthenticated && auth.role === "customer";

  useEffect(() => {
    setWishlist(read(WISHLIST));
    setRecent(read(RECENT));
    return () => clearTimeout(timer.current);
  }, []);

  const notify = useCallback((text, link) => {
    clearTimeout(timer.current);
    setToast({ text, link });
    timer.current = setTimeout(() => setToast(null), 4500);
  }, []);

  const refreshCart = useCallback(async () => {
    if (!isCustomer) return setCartCount(0);
    try {
      const { data } = await axios.get("/api/cart/getCartItems");
      setCartCount((data.cartProducts || []).reduce((sum, line) => sum + line.quantity, 0));
    } catch {
      setCartCount(0);
    }
  }, [isCustomer]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (product, quantity = 1) => {
    const signIn = () => notify("Sign in to add items to your cart.", { href: `${LOGIN}?next=${encodeURIComponent(window.location.pathname)}`, label: "Sign in" });
    // While the sign-in check is still running, the server decides.
    if (!isCustomer && !auth.isLoading) {
      signIn();
      return false;
    }
    try {
      const { data } = await axios.post("/api/cart/addToCart", { productId: product._id, quantity });
      if (!data.success) {
        notify("There isn't enough stock for that quantity.");
        return false;
      }
      notify(`${product.name} added to cart.`, { href: "/components/customerComponents/cart", label: "View cart" });
      flyToCart(product._id);
      if (isCustomer) refreshCart();
      return true;
    } catch (error) {
      if (error.response?.status === 401) {
        signIn();
        return false;
      }
      notify(error.response?.data?.message || "That didn't work. Please try again.");
      return false;
    }
  };

  const toggleWish = (id) => {
    const next = wishlist.includes(id) ? wishlist.filter((item) => item !== id) : [id, ...wishlist];
    setWishlist(next);
    write(WISHLIST, next);
  };

  const rememberView = useCallback((id) => {
    const next = [id, ...read(RECENT).filter((item) => item !== id)].slice(0, 8);
    write(RECENT, next);
    setRecent(next);
  }, []);

  return (
    <StoreContext.Provider value={{ cartCount, refreshCart, addToCart, wishlist, toggleWish, recent, rememberView, notify }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-20 z-[110] flex justify-center">
        {toast && (
          <div className="toast pointer-events-auto flex max-w-lg items-center gap-4 rounded-md bg-[var(--ink)] px-5 py-3.5 text-[15px] text-white shadow-xl">
            <span>{toast.text}</span>
            {toast.link && (
              <Link href={toast.link.href} onClick={() => setToast(null)} className="shrink-0 font-semibold text-[var(--sun)] underline underline-offset-4">
                {toast.link.label}
              </Link>
            )}
          </div>
        )}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used within a StoreProvider");
  return context;
}
