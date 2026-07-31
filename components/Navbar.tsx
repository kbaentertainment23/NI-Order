'use client';

import React from 'react';
import { ShoppingBag, Search, Lock, Unlock, ShieldCheck, Store, X } from 'lucide-react';
import { StoreSettings } from '@/lib/types';

interface NavbarProps {
  settings: StoreSettings;
  cartCount: number;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onOpenCart: () => void;
  isAdminLoggedIn: boolean;
  onOpenAdminLogin: () => void;
  onOpenAdminDashboard: () => void;
  onLogoutAdmin: () => void;
}

export function Navbar({
  settings,
  cartCount,
  searchQuery,
  setSearchQuery,
  onOpenCart,
  isAdminLoggedIn,
  onOpenAdminLogin,
  onOpenAdminDashboard,
  onLogoutAdmin,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md text-neutral-900 shadow-2xs border-b border-neutral-200/90">
      {/* Top Announcement Bar */}
      {settings.announcement && (
        <div className="bg-neutral-900 text-amber-300 text-[11px] sm:text-xs py-1.5 overflow-hidden relative border-b border-neutral-800">
          <div className="animate-marquee font-medium tracking-wide">
            <span className="inline-block px-8">✨ {settings.announcement}</span>
            <span className="inline-block px-8">✨ {settings.announcement}</span>
            <span className="inline-block px-8">✨ {settings.announcement}</span>
            <span className="inline-block px-8">✨ {settings.announcement}</span>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-18 gap-2 sm:gap-6">
          
          {/* Logo & Store Title */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.storeName}
                className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl object-cover shadow-2xs border border-neutral-200/90"
              />
            ) : (
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-neutral-900 flex items-center justify-center text-white shadow-2xs border border-neutral-800">
                <Store className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
              </div>
            )}
            <div className="hidden xs:block">
              <h1 className="text-sm sm:text-lg font-bold font-serif tracking-tight text-neutral-900 leading-tight">
                {settings.storeName}
              </h1>
              <p className="text-[10px] text-neutral-500 font-sans line-clamp-1 hidden md:block">
                {settings.tagline}
              </p>
            </div>
          </div>

          {/* Search Field (Marketplace Style Search Bar) */}
          <div className="flex-1 max-w-xl mx-1 sm:mx-4">
            <div className="relative flex items-center">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari ukiran, batik, perak, gerabah..."
                className="w-full bg-neutral-100 text-neutral-900 placeholder-neutral-400 text-xs sm:text-sm rounded-full pl-8 sm:pl-9 pr-8 py-1.5 sm:py-2 border border-neutral-200/90 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-800/20 focus:border-amber-800 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
            
            {/* Cart Button */}
            <button
              type="button"
              onClick={onOpenCart}
              id="cart-button"
              className="relative p-2 sm:px-3.5 sm:py-2 rounded-xl sm:rounded-2xl bg-neutral-100 hover:bg-neutral-200/80 text-neutral-900 flex items-center gap-2 transition border border-neutral-200/90 shadow-2xs active:scale-95 cursor-pointer"
              title="Lihat Keranjang"
            >
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-neutral-800" />
              <span className="text-xs sm:text-sm font-bold hidden sm:inline">Keranjang</span>
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 sm:static bg-emerald-600 text-white text-[10px] sm:text-xs font-extrabold w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center animate-bounce shadow-2xs">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Admin Authentication Option */}
            {isAdminLoggedIn ? (
              <div className="flex items-center gap-1 bg-neutral-100 border border-neutral-200 rounded-xl px-2 py-1 text-xs">
                <button
                  type="button"
                  onClick={onOpenAdminDashboard}
                  className="text-neutral-800 hover:text-black font-semibold flex items-center gap-1 py-0.5 px-1 cursor-pointer"
                  title="Dashboard Admin"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="hidden md:inline">Admin</span>
                </button>
                <span className="text-neutral-300">|</span>
                <button
                  type="button"
                  onClick={onLogoutAdmin}
                  className="text-neutral-500 hover:text-neutral-800 py-0.5 px-1 cursor-pointer"
                  title="Keluar"
                >
                  <Unlock className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAdminLogin}
                className="opacity-40 hover:opacity-100 p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 transition-all cursor-pointer"
                title="Akses Admin"
              >
                <Lock className="w-3.5 h-3.5" />
              </button>
            )}

          </div>

        </div>
      </div>
    </header>
  );
}

