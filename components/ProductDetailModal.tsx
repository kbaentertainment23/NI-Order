'use client';

import React, { useState } from 'react';
import { X, Star, MapPin, ShoppingBag, ShieldCheck, Truck, Plus, Minus, Send, Clock, Maximize2, Minimize2 } from 'lucide-react';
import { Product, StoreSettings } from '@/lib/types';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';
import { formatRupiah } from '@/lib/format';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number, notes: string) => void;
  onDirectBuyWhatsApp: (product: Product, quantity: number, notes: string) => void;
  settings: StoreSettings;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  onDirectBuyWhatsApp,
  settings,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>(product?.imageFit || 'contain');

  useLockBodyScroll(Boolean(product));

  if (!product) return null;

  const isPreOrder = Boolean(product.isPreOrder) || product.stock <= 0;
  const isOutOfStock = false;

  const handleDecrease = () => {
    if (quantity > 1) setQuantity(quantity - 1);
  };

  const handleIncrease = () => {
    if (!isPreOrder && quantity >= product.stock) return;
    if (quantity < 99) setQuantity(quantity + 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-neutral-900/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="bg-white border border-neutral-200 rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-3xl max-h-[92vh] sm:max-h-none overflow-y-auto text-neutral-900 relative my-0 sm:my-auto">
        
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 bg-white/80 hover:bg-white text-neutral-600 hover:text-neutral-900 p-2 rounded-full transition border border-neutral-200 shadow-xs cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          
          {/* Left: Product Image */}
          <div className="relative aspect-square md:aspect-auto w-full min-h-[320px] md:min-h-[440px] bg-stone-100 flex items-center justify-center overflow-hidden group">
            {/* Ambient Decorative Background behind the product image */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
              {/* 1. Dynamic Blurred Image Glow matching product colors */}
              <img
                src={product.imageUrl}
                alt=""
                className={`w-full h-full object-cover scale-125 blur-2xl transition-opacity duration-500 ${
                  fitMode === 'contain' ? 'opacity-35' : 'opacity-0'
                }`}
              />

              {/* 2. Warm Radial Craftsman Spotlight */}
              <div className="absolute inset-0 bg-radial from-amber-500/10 via-stone-100/50 to-stone-200/90 mix-blend-multiply" />

              {/* 3. Subtle Woven / Artisan Pattern Overlay */}
              <div 
                className="absolute inset-0 opacity-[0.06]"
                style={{
                  backgroundImage: `radial-gradient(#78350f 1px, transparent 1px)`,
                  backgroundSize: '16px 16px'
                }}
              />

              {/* 4. Elegant Decorative Craft Corner Frames */}
              <div className="absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-amber-900/30 rounded-tl-md" />
              <div className="absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-amber-900/30 rounded-tr-md" />
              <div className="absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-amber-900/30 rounded-bl-md" />
              <div className="absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-amber-900/30 rounded-br-md" />

              {/* 5. Subtle Handmade Quality Watermark */}
              <div className="absolute bottom-12 left-1/2 -translate-x-1/2 text-[10px] font-serif uppercase tracking-[0.25em] text-amber-950/20 font-bold whitespace-nowrap">
                ✦ Karya Seni Asli Nusantara ✦
              </div>
            </div>

            <img
              src={product.imageUrl}
              alt={product.name}
              className={`relative z-10 w-full h-full transition-all duration-300 drop-shadow-sm ${
                fitMode === 'contain' ? 'object-contain p-4 max-h-[420px]' : 'object-cover'
              }`}
            />

            {/* View Mode Switcher Toggle */}
            <button
              type="button"
              onClick={() => setFitMode(fitMode === 'contain' ? 'cover' : 'contain')}
              className="absolute bottom-3 right-3 bg-white/95 hover:bg-white text-neutral-800 text-[11px] font-semibold px-2.5 py-1.5 rounded-xl border border-neutral-200 shadow-sm backdrop-blur-sm flex items-center gap-1.5 transition cursor-pointer active:scale-95 z-20"
              title="Ganti Mode Tampilan Foto"
            >
              {fitMode === 'contain' ? (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-amber-700" />
                  <span>Foto Penuh (Utuh)</span>
                </>
              ) : (
                <>
                  <Minimize2 className="w-3.5 h-3.5 text-neutral-600" />
                  <span>Isi Frame</span>
                </>
              )}
            </button>

            {isPreOrder ? (
              <span className="absolute top-4 left-4 z-20 bg-amber-600 text-white text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-xs flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Pre-Order</span>
              </span>
            ) : product.badge ? (
              <span className="absolute top-4 left-4 z-20 bg-neutral-900 text-white text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-xs">
                {product.badge}
              </span>
            ) : null}
          </div>

          {/* Right: Product Specs & Ordering */}
          <div className="p-6 sm:p-8 flex flex-col justify-between space-y-5">
            <div>
              {/* Origin & Material */}
              <div className="flex items-center gap-2 text-xs font-medium text-neutral-700 mb-2">
                <span className="flex items-center gap-1 bg-neutral-100 px-2.5 py-1 rounded-md border border-neutral-200">
                  <MapPin className="w-3.5 h-3.5 text-amber-700" />
                  {product.origin}
                </span>
                <span className="bg-neutral-100 px-2.5 py-1 rounded-md text-neutral-700 border border-neutral-200">
                  {product.material}
                </span>
              </div>

              {/* Title */}
              <h2 className="text-xl sm:text-2xl font-bold font-serif text-neutral-900 mb-2 leading-tight">
                {product.name}
              </h2>

              {/* Rating & Stock / Pre-Order Badge */}
              <div className="flex items-center gap-2.5 text-xs mb-3 flex-wrap">
                <div className="flex items-center text-amber-600">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  <span className="font-bold ml-1 text-neutral-800">{product.rating}</span>
                </div>
                <span className="text-neutral-300">•</span>
                <span className="text-neutral-500">{product.reviewCount} ulasan</span>
                <span className="text-neutral-300">•</span>
                {isPreOrder ? (
                  <span className="text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    Pre-Order
                  </span>
                ) : (
                  <span className="text-emerald-700 font-medium">Stok: {product.stock} pcs</span>
                )}
              </div>

              {/* Price */}
              <div className="bg-neutral-50 p-3.5 sm:p-4 rounded-2xl border border-neutral-200 mb-3.5 flex items-baseline gap-3">
                <span className="text-2xl sm:text-3xl font-extrabold text-neutral-900">
                  {formatRupiah(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-sm text-neutral-400 line-through">
                    {formatRupiah(product.originalPrice)}
                  </span>
                )}
              </div>

              {/* Pre-Order Notice Box */}
              {isPreOrder && (
                <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-3 mb-3.5 text-xs text-amber-900 flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-amber-900">Estimasi Pengerjaan Pre-Order:</p>
                    <p className="mt-0.5 text-amber-800 leading-snug">
                      Produk ini dibuat khusus oleh pengrajin. Estimasi waktu pembuatan: <span className="font-bold text-amber-950 underline">{product.preOrderLeadTime || '7 - 14 Hari Kerja'}</span>.
                    </p>
                  </div>
                </div>
              )}

              {/* Description */}
              <div className="space-y-1.5 mb-3.5">
                <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  Deskripsi Karya:
                </h4>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed max-h-28 overflow-y-auto pr-1">
                  {product.description}
                </p>
              </div>

              {/* Custom Notes / Request */}
              <div className="mb-3.5">
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Catatan Khusus (Opsional):
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Request ukiran nama, ukuran khusus, dll."
                  className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              {/* Quantity Selector */}
              <div className="flex items-center justify-between py-2 border-t border-b border-neutral-200 mb-3.5">
                <span className="text-xs font-semibold text-neutral-700">Jumlah Pesanan:</span>
                <div className="flex items-center gap-3 bg-neutral-100 p-1 rounded-xl border border-neutral-200">
                  <button
                    onClick={handleDecrease}
                    disabled={quantity <= 1}
                    className="p-1.5 rounded-lg text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200 disabled:opacity-30 transition cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold text-neutral-900">
                    {quantity}
                  </span>
                  <button
                    onClick={handleIncrease}
                    disabled={!isPreOrder && quantity >= product.stock}
                    className="p-1.5 rounded-lg text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200 disabled:opacity-30 transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    onAddToCart(product, quantity, notes);
                    onClose();
                  }}
                  disabled={isOutOfStock}
                  className={`py-3 px-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    isPreOrder
                      ? 'bg-amber-900 hover:bg-amber-800 text-white border-amber-900'
                      : 'bg-neutral-100 hover:bg-neutral-200/80 text-neutral-900 border-neutral-200'
                  }`}
                >
                  {isPreOrder ? (
                    <>
                      <Clock className="w-4 h-4 text-amber-300" />
                      <span>+ Pre-Order</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4 text-neutral-700" />
                      <span>+ Keranjang</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => {
                    onDirectBuyWhatsApp(product, quantity, notes);
                    onClose();
                  }}
                  disabled={isOutOfStock}
                  className="py-3 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition shadow-xs active:scale-95 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{isPreOrder ? 'PO via WA' : 'Beli via WA'}</span>
                </button>
              </div>

              {/* Assurance note */}
              <div className="flex items-center justify-center gap-4 text-[11px] text-neutral-500 pt-1">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> 100% Asli Handcrafted
                </span>
                <span className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-neutral-700" /> Garansi Aman Sampai
                </span>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
