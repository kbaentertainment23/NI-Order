'use client';

import React from 'react';
import { StoreSettings } from '@/lib/types';
import { ShieldCheck, Truck, MessageCircle, Sparkles, Award } from 'lucide-react';
import { buildWhatsAppLink } from '@/lib/format';

interface StoreHeroProps {
  settings: StoreSettings;
  onExploreClick: () => void;
}

export function StoreHero({ settings, onExploreClick }: StoreHeroProps) {
  return (
    <section className="relative overflow-hidden bg-stone-100/70 text-neutral-900 py-10 sm:py-16 px-4 sm:px-6 lg:px-8 border-b border-neutral-200/80">
      
      {/* Background Decorative Pattern */}
      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#a3a3a3_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
        
        {/* Left Content */}
        <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
          
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-neutral-200 text-neutral-800 text-xs font-semibold shadow-xs">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>Katalog Resmi Kerajinan Tangan Indonesia</span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold font-serif text-neutral-900 tracking-tight leading-tight">
            Warisan Karya Seni & Kerajinan <span className="text-amber-800 underline decoration-amber-200 decoration-wavy">Nusantara</span>
          </h1>

          <p className="text-xs sm:text-base text-neutral-600 max-w-2xl leading-relaxed">
            Dapatkan produk Nyiur Indah langsung dari pengrajin.
            <span className="block mt-1 font-medium text-neutral-800">
              Pesan mudah & transparan: pilih barang, masukkan keranjang, dan langsung terhubung ke WhatsApp dengan Invoice otomatis!
            </span>
          </p>

          {/* Quick Feature Badges */}
          <div className="grid grid-cols-3 gap-2 pt-2 max-w-lg mx-auto lg:mx-0">
            <div className="bg-white p-2.5 rounded-2xl border border-neutral-200/80 text-center shadow-xs">
              <Award className="w-5 h-5 mx-auto text-amber-600 mb-1" />
              <div className="text-[11px] font-bold text-neutral-800">100% Asli</div>
              <div className="text-[9px] text-neutral-500">Handmade Quality</div>
            </div>

            <div className="bg-white p-2.5 rounded-2xl border border-neutral-200/80 text-center shadow-xs">
              <Truck className="w-5 h-5 mx-auto text-neutral-800 mb-1" />
              <div className="text-[11px] font-bold text-neutral-800">Aman Sampai</div>
              <div className="text-[9px] text-neutral-500">Garansi Pengiriman</div>
            </div>

            <div className="bg-white p-2.5 rounded-2xl border border-neutral-200/80 text-center shadow-xs">
              <MessageCircle className="w-5 h-5 mx-auto text-emerald-600 mb-1" />
              <div className="text-[11px] font-bold text-neutral-800">Chat WA Direct</div>
              <div className="text-[9px] text-neutral-500">Invoice Otomatis</div>
            </div>
          </div>

          {/* CTA */}
          <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3">
            <button
              onClick={onExploreClick}
              className="py-3 px-6 rounded-2xl bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs sm:text-sm shadow-sm transition active:scale-95 flex items-center gap-2"
            >
              <span>Lihat Katalog Barang</span>
            </button>

            <a
              href={buildWhatsAppLink(settings.adminPhone, 'halo admin, ada yang ingin saya tanyakan')}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 px-5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs sm:text-sm transition flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>Tanya Admin WA</span>
            </a>
          </div>

        </div>

        {/* Right Hero Showcase Image Card */}
        <div className="lg:col-span-5 relative">
          <div className="relative mx-auto max-w-sm lg:max-w-none rounded-3xl overflow-hidden shadow-md border border-neutral-200 group bg-white p-1">
            <div className="rounded-2xl overflow-hidden relative">
              <img
                src={settings.heroBannerImage || "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=800&auto=format&fit=crop"}
                alt="Kerajinan Nusantara"
                className="w-full h-64 sm:h-80 lg:h-96 object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-900/80 via-transparent to-transparent" />
              
              <div className="absolute bottom-4 left-4 right-4 p-4 bg-white/90 backdrop-blur-md rounded-2xl border border-neutral-200 text-xs space-y-1 shadow-xs">
                <div className="flex items-center justify-between text-neutral-900 font-bold">
                  <span>{settings.storeName}</span>
                  <span className="flex items-center gap-1 text-emerald-700 text-[10px]">
                    <ShieldCheck className="w-3.5 h-3.5" /> Terverifikasi
                  </span>
                </div>
                <p className="text-[11px] text-neutral-600 font-sans line-clamp-1">
                  {settings.address}
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
