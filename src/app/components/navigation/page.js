'use client'
import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import axios from 'axios'
import { useAuth } from '@/app/context/AuthContext'
import { FiArrowRight, FiArrowUpRight, FiBox, FiHome, FiLogOut, FiShoppingBag, FiShoppingCart, FiUser } from 'react-icons/fi'
import { motion } from 'framer-motion'
import BrandLogo from '@/app/components/shared/BrandLogo'
import 'primeicons/primeicons.css'

export default function Navigation() {
  const router = useRouter()
  const pathname = usePathname()
  const { auth, setAuth } = useAuth()

  const logout = async () => {
    try {
      const response = await axios.post("/api/authentication/logout")
      if (response.data.success) {
        setAuth({
          isAuthenticated: false,
          role: null,
          isLoading: false,
          error: null
        })
        window.location.replace("/components/authentication/login")
      }
    } catch (error) {
    }
  }

  if (auth.isLoading) {
    return (
      <div className="flex justify-center items-center h-screen bg-slate-900 text-white">
        <i className="pi pi-spin pi-spinner text-2xl text-indigo-400"></i>
      </div>
    )
  }

  const navItems = auth.isAuthenticated
    ? [
        { label: "Home", icon: FiHome, href: "/components/dashboard/customer" },
        { label: "Products", icon: FiBox, href: "/shop" },
        { label: "Cart", icon: FiShoppingCart, href: "/components/customerComponents/cart" },
        { label: "Payments", icon: FiShoppingBag, href: "/components/customerComponents/payment" },
        { label: "Orders", icon: FiShoppingBag, href: "/components/customerComponents/order" },
        { label: "Profile", icon: FiUser, href: "/components/customerComponents/profile" },
      ]
    : [
        { label: "Home", icon: FiHome, href: "/" },
        { label: "Products", icon: FiBox, href: "/shop" },
        { label: "Login", icon: FiUser, href: "/components/authentication/login" },
      ]

  const headerMotion = {
    hidden: { opacity: 0, y: -16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] }
    }
  }

  return (
    <motion.header
      variants={headerMotion}
      initial="hidden"
      animate="visible"
      className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/80 backdrop-blur-md shadow-xs"
    >
      <div className="section-shell flex items-center justify-between py-3.5 sm:py-4">
        <button
          onClick={() => router.push(auth.isAuthenticated ? "/components/dashboard/customer" : "/")}
          className="flex items-center gap-3 text-left transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          <BrandLogo />
        </button>

        <div className="flex items-center gap-3">
          <nav className="hidden md:flex items-center gap-1 rounded-full border border-slate-200/90 bg-slate-100/80 p-1.5 shadow-inner">
            {navItems.map(({ label, icon: Icon, href }) => {
              const isActive = pathname === href
              return (
                <button
                  key={label}
                  onClick={() => router.push(href)}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? "bg-white text-indigo-600 shadow-sm font-semibold"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                  }`}
                >
                  <Icon className={`text-base ${isActive ? 'text-indigo-600' : 'text-slate-500'}`} />
                  <span>{label}</span>
                </button>
              )
            })}
          </nav>

          {auth.isAuthenticated ? (
            <div className="flex items-center gap-2">
              <button
                onClick={logout}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-red-600 active:scale-95"
              >
                <FiLogOut className="text-base" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => router.push('/components/authentication/login')}
              className="brand-button flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-md shadow-indigo-500/20 active:scale-95"
            >
              <span>Sign In</span>
              <FiArrowRight className="text-base" />
            </button>
          )}
        </div>
      </div>

      {/* Mobile navigation bar */}
      <div className="md:hidden flex items-center justify-around border-t border-slate-200/60 bg-white/95 px-2 py-2 overflow-x-auto">
        {navItems.map(({ label, icon: Icon, href }) => {
          const isActive = pathname === href
          return (
            <button
              key={label}
              onClick={() => router.push(href)}
              className={`flex flex-col items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                isActive ? "text-indigo-600 font-semibold" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon className="text-lg" />
              <span>{label}</span>
            </button>
          )
        })}
      </div>
    </motion.header>
  )
}
