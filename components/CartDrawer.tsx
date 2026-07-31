'use client';

import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, Send, ShoppingBag, MapPin, User, Phone, FileText, Clock, Truck, Check, ShieldCheck, Camera } from 'lucide-react';
import { CartItem, StoreSettings, Order } from '@/lib/types';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';
import {
  formatRupiah,
  generateInvoiceNumber,
  buildWhatsAppInvoiceUrl,
  calculateShippingOptions,
} from '@/lib/format';
import confetti from 'canvas-confetti';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  settings: StoreSettings;
  onSaveOrderToFirestore: (order: Order) => Promise<void>;
}

export function CartDrawer({
  isOpen,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  settings,
  onSaveOrderToFirestore,
}: CartDrawerProps) {
  useLockBodyScroll(isOpen);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [selectedArea, setSelectedArea] = useState<string>('singaraja');
  const [paymentType, setPaymentType] = useState<'dp50' | 'full'>('dp50');
  const [orderNotes, setOrderNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const hasPreOrderItems = cart.some((item) => item.product.isPreOrder || item.isPreOrder || item.product.stock <= 0);

  const subtotalAmount = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const shippingOptions = calculateShippingOptions(subtotalAmount, settings);
  const currentOption = shippingOptions.find((o) => o.id === selectedArea) || shippingOptions[0];
  const finalTotalAmount = subtotalAmount + currentOption.cost;

  const dpAmount = paymentType === 'dp50' ? Math.ceil(finalTotalAmount * 0.5) : finalTotalAmount;
  const remainingAmount = finalTotalAmount - dpAmount;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      setErrorMessage('Mohon lengkapi Nama, No. WhatsApp, dan Alamat Pengiriman.');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const timestamp = new Date().getTime();
      const newOrder: Order = {
        id: `ord-${timestamp}-${cart.length}`,
        invoiceNumber: generateInvoiceNumber(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        shippingCourierName: currentOption.name,
        subtotalAmount,
        shippingCost: currentOption.cost,
        paymentType,
        dpAmount,
        remainingAmount,
        notes: orderNotes.trim(),
        items: cart.map((item) => ({
          productId: item.product.id,
          name: item.product.name,
          price: item.product.price,
          quantity: item.quantity,
          total: item.product.price * item.quantity,
          isPreOrder: Boolean(item.product.isPreOrder || item.isPreOrder || item.product.stock <= 0),
          preOrderLeadTime: item.product.preOrderLeadTime || item.preOrderLeadTime,
        })),
        totalAmount: finalTotalAmount,
        status: 'Menunggu Pembayaran',
        createdAt: timestamp,
      };

      // Save order to Firestore
      await onSaveOrderToFirestore(newOrder);

      // Trigger celebratory confetti
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });

      // Build WhatsApp Invoice Link
      const waUrl = buildWhatsAppInvoiceUrl(newOrder, settings);

      // Clear cart
      onClearCart();
      setIsSubmitting(false);
      onClose();

      // Open WhatsApp link in new tab or direct window
      window.open(waUrl, '_blank');
    } catch (err) {
      console.error('Error checking out:', err);
      setErrorMessage('Gagal memproses pesanan. Silakan coba lagi.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
        <div className="w-full sm:w-screen sm:max-w-md bg-white border-l border-neutral-200 text-neutral-900 shadow-2xl flex flex-col justify-between">
          
          {/* Drawer Header */}
          <div className="p-4 sm:p-6 bg-neutral-50 border-b border-neutral-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-neutral-800" />
              <h2 className="font-bold text-lg text-neutral-900 font-serif">
                Keranjang Pesanan ({cart.length})
              </h2>
            </div>
            <button
              onClick={onClose}
              className="text-neutral-500 hover:text-neutral-900 p-1 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Body - Cart Items & Form */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            
            {cart.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <div className="w-16 h-16 mx-auto rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <p className="text-neutral-700 font-medium text-sm">
                  Keranjang belanja Anda masih kosong.
                </p>
                <p className="text-neutral-400 text-xs">
                  Pilih produk kerajinan favorit Anda dan masukkan ke keranjang.
                </p>
              </div>
            ) : (
              <>
                {/* List of Cart Items */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-neutral-500 uppercase tracking-wider pb-1 border-b border-neutral-200">
                    <span>Produk Dipilih</span>
                    <button
                      onClick={onClearCart}
                      className="text-red-600 hover:text-red-700 text-[11px] font-normal flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Kosongkan
                    </button>
                  </div>

                  {cart.map((item) => {
                    const isPO = Boolean(item.product.isPreOrder || item.isPreOrder || item.product.stock <= 0);
                    return (
                      <div
                        key={item.product.id}
                        className="flex gap-3 bg-neutral-50 p-3 rounded-2xl border border-neutral-200/80 items-center"
                      >
                        <div className="relative flex-shrink-0">
                          <img
                            src={item.product.imageUrl}
                            alt={item.product.name}
                            className="w-16 h-16 object-cover rounded-xl bg-neutral-200"
                          />
                          {isPO && (
                            <span className="absolute -top-1.5 -left-1.5 bg-amber-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow-xs flex items-center gap-0.5">
                              <Clock className="w-2.5 h-2.5" /> PO
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-1">
                            <h4 className="text-xs font-semibold text-neutral-900 truncate">
                              {item.product.name}
                            </h4>
                          </div>

                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs font-bold text-neutral-900">
                              {formatRupiah(item.product.price)}
                            </span>
                            {isPO && (
                              <span className="text-[10px] text-amber-800 bg-amber-100/80 px-1.5 py-0.2 rounded border border-amber-200 font-medium">
                                PO ({item.product.preOrderLeadTime || item.preOrderLeadTime || '7-14 hari'})
                              </span>
                            )}
                          </div>

                          {item.notes && (
                            <div className="text-[10px] text-neutral-500 italic mt-0.5 truncate">
                              &quot;{item.notes}&quot;
                            </div>
                          )}

                          {/* Qty Stepper */}
                          <div className="flex items-center justify-between mt-2">
                            <div className="flex items-center gap-2 bg-white px-2 py-0.5 rounded-lg border border-neutral-200">
                              <button
                                onClick={() =>
                                  onUpdateQuantity(item.product.id, item.quantity - 1)
                                }
                                className="text-neutral-500 hover:text-neutral-900 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-bold text-neutral-900">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() =>
                                  onUpdateQuantity(item.product.id, item.quantity + 1)
                                }
                                disabled={!isPO && item.quantity >= item.product.stock}
                                className="text-neutral-500 hover:text-neutral-900 disabled:opacity-30 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <button
                              onClick={() => onRemoveItem(item.product.id)}
                              className="text-neutral-400 hover:text-red-600 p-1 transition cursor-pointer"
                              title="Hapus Barang"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pre-Order Banner if cart contains Pre-Order items */}
                {hasPreOrderItems && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs text-amber-900 flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-amber-950">Pesanan Mengandung Produk Pre-Order (PO)</p>
                      <p className="text-[11px] text-amber-800 mt-0.5 leading-snug">
                        Produk PO akan langsung diproses buat oleh pengrajin setelah pembayaran terkonfirmasi via WhatsApp.
                      </p>
                    </div>
                  </div>
                )}

                {/* Buyer Information Form */}
                <form id="checkout-form" onSubmit={handleCheckout} className="space-y-3 pt-2">
                  <div className="text-xs font-semibold text-neutral-800 uppercase tracking-wider pb-1 border-b border-neutral-200 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-neutral-600" />
                    <span>Data Alamat Pengiriman</span>
                  </div>

                  {errorMessage && (
                    <div className="p-2.5 bg-red-50 text-red-700 border border-red-200 rounded-xl text-xs">
                      {errorMessage}
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                      Nama Lengkap *
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Contoh: Budi Santoso"
                        className="w-full bg-neutral-50 text-neutral-900 text-xs sm:text-sm rounded-xl pl-9 pr-3 py-2.5 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 min-h-[42px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                      Nomor WhatsApp *
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
                      <input
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="Contoh: 081234567890"
                        className="w-full bg-neutral-50 text-neutral-900 text-xs sm:text-sm rounded-xl pl-9 pr-3 py-2.5 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 min-h-[42px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                      Alamat Pengiriman Lengkap *
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 w-3.5 h-3.5 text-neutral-400" />
                      <textarea
                        required
                        rows={2}
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                        placeholder="Masukkan Jalan, Gang/No. Rumah, Desa/Kelurahan, Singaraja..."
                        className="w-full bg-neutral-50 text-neutral-900 text-xs sm:text-sm rounded-xl pl-9 pr-3 py-2.5 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                  </div>

                  {/* Area Pengiriman Singaraja / Luar Singaraja Selection */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between items-center">
                      <label className="block text-[11px] font-bold text-neutral-800">
                        Area / Opsi Pengiriman *
                      </label>
                      <span className="text-[10px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded font-semibold border border-amber-200">
                        Gratis Ongkir ≥ {formatRupiah(settings.freeShippingThreshold ?? 300000)}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {shippingOptions.map((opt) => {
                        const isSelected = selectedArea === opt.id;
                        return (
                          <div
                            key={opt.id}
                            onClick={() => setSelectedArea(opt.id)}
                            className={`p-2.5 rounded-xl border transition cursor-pointer flex items-start justify-between gap-2 ${
                              isSelected
                                ? 'bg-amber-50/90 border-amber-500 ring-2 ring-amber-500/20 shadow-xs'
                                : 'bg-white border-neutral-200 hover:border-neutral-300'
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <div
                                className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 ${
                                  isSelected ? 'border-amber-600 bg-amber-600 text-white' : 'border-neutral-300 bg-white'
                                }`}
                              >
                                {isSelected && <Check className="w-2.5 h-2.5" />}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-xs text-neutral-900">{opt.name}</span>
                                  {opt.badge && (
                                    <span className="text-[9px] font-extrabold bg-amber-200/80 text-amber-900 px-1.5 py-0.2 rounded uppercase">
                                      {opt.badge}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-neutral-500 mt-0.5">{opt.description}</p>
                              </div>
                            </div>

                            <div className="text-right flex-shrink-0">
                              {opt.isFree ? (
                                <span className="text-emerald-700 font-extrabold text-xs">GRATIS</span>
                              ) : opt.cost === 0 ? (
                                <span className="text-amber-800 font-bold text-[11px]">Ditanggung Pembeli</span>
                              ) : (
                                <span className="font-bold text-xs text-neutral-900">
                                  {formatRupiah(opt.cost)}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Skema Pembayaran: DP 50% vs Lunas */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between items-center">
                      <label className="block text-[11px] font-bold text-neutral-800">
                        Skema Pembayaran *
                      </label>
                      <span className="text-[10px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded font-semibold border border-amber-200">
                        Minimal DP 50%
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div
                        onClick={() => setPaymentType('dp50')}
                        className={`p-2.5 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                          paymentType === 'dp50'
                            ? 'bg-amber-50/90 border-amber-500 ring-2 ring-amber-500/20 shadow-xs'
                            : 'bg-white border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-extrabold text-xs text-neutral-900">DP 50% (Uang Muka)</span>
                          <div
                            className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                              paymentType === 'dp50' ? 'border-amber-600 bg-amber-600 text-white' : 'border-neutral-300'
                            }`}
                          >
                            {paymentType === 'dp50' && <Check className="w-2.5 h-2.5" />}
                          </div>
                        </div>
                        <p className="text-[10px] text-neutral-500 leading-snug">
                          Bayar DP min. 50% agar pesanan langsung diproses pengrajin
                        </p>
                      </div>

                      <div
                        onClick={() => setPaymentType('full')}
                        className={`p-2.5 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                          paymentType === 'full'
                            ? 'bg-amber-50/90 border-amber-500 ring-2 ring-amber-500/20 shadow-xs'
                            : 'bg-white border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-extrabold text-xs text-neutral-900">Lunas 100%</span>
                          <div
                            className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                              paymentType === 'full' ? 'border-amber-600 bg-amber-600 text-white' : 'border-neutral-300'
                            }`}
                          >
                            {paymentType === 'full' && <Check className="w-2.5 h-2.5" />}
                          </div>
                        </div>
                        <p className="text-[10px] text-neutral-500 leading-snug">
                          Pembayaran penuh sekaligus di awal
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                      Catatan Tambahan (Opsional)
                    </label>
                    <div className="relative">
                      <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
                      <input
                        type="text"
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="Contoh: Titip di rumah tetangga / Pesan khusus"
                        className="w-full bg-neutral-50 text-neutral-900 text-xs sm:text-sm rounded-xl pl-9 pr-3 py-2.5 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 min-h-[42px]"
                      />
                    </div>
                  </div>
                </form>
              </>
            )}

          </div>

          {/* Drawer Footer - Total & Direct Checkout */}
          {cart.length > 0 && (
            <div className="p-4 sm:p-6 bg-neutral-50 border-t border-neutral-200 space-y-3">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal Produk</span>
                  <span className="font-semibold text-neutral-900">{formatRupiah(subtotalAmount)}</span>
                </div>
                <div className="flex justify-between items-center text-neutral-600">
                  <span className="flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 text-neutral-500" /> Ongkir ({currentOption.name}):
                  </span>
                  {currentOption.isFree ? (
                    <span className="text-emerald-700 font-bold bg-emerald-100 px-2 py-0.5 rounded text-[11px]">
                      GRATIS ONGKIR
                    </span>
                  ) : currentOption.cost === 0 ? (
                    <span className="text-amber-800 font-bold bg-amber-50 border border-amber-200 px-2 py-0.5 rounded text-[11px]">
                      Ditanggung Pembeli
                    </span>
                  ) : (
                    <span className="font-semibold text-neutral-900">
                      {formatRupiah(currentOption.cost)}
                    </span>
                  )}
                </div>
                {!currentOption.isFree && currentOption.cost > 0 && subtotalAmount < (settings.freeShippingThreshold ?? 300000) && (
                  <p className="text-[10px] text-neutral-500 italic text-right">
                    *Tambah belanja {formatRupiah((settings.freeShippingThreshold ?? 300000) - subtotalAmount)} lagi untuk GRATIS ONGKIR!
                  </p>
                )}
                <div className="flex justify-between text-xs sm:text-sm font-semibold text-neutral-700 pt-1.5 border-t border-neutral-200">
                  <span>Total Tagihan Pesanan:</span>
                  <span className="text-neutral-900 font-bold">{formatRupiah(finalTotalAmount)}</span>
                </div>

                {/* Ringkasan DP 50% vs Lunas */}
                {paymentType === 'dp50' ? (
                  <div className="bg-amber-100/80 border border-amber-300/90 rounded-xl p-2.5 space-y-1 mt-1">
                    <div className="flex justify-between items-center font-extrabold text-amber-950 text-xs sm:text-sm">
                      <span>👉 DP 50% Wajib Dibayar:</span>
                      <span className="text-emerald-800 font-extrabold text-sm sm:text-base">{formatRupiah(dpAmount)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-amber-900 pt-0.5 border-t border-amber-200/80">
                      <span>Sisa Pelunasan:</span>
                      <span className="font-bold">{formatRupiah(remainingAmount)}</span>
                    </div>
                    <p className="text-[10px] text-amber-800 italic pt-0.5">
                      *Harap transfer DP minimal <strong>{formatRupiah(dpAmount)}</strong> agar pesanan dikerjakan/diproses.
                    </p>
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex justify-between items-center text-xs mt-1">
                    <span className="font-bold text-emerald-950">Wajib Dibayar (Lunas 100%):</span>
                    <span className="font-extrabold text-emerald-800 text-sm sm:text-base">{formatRupiah(finalTotalAmount)}</span>
                  </div>
                )}

                {/* Notice Wajib Kirim Bukti Transfer DP */}
                <div className="bg-amber-50 border border-amber-300 rounded-xl p-2.5 flex items-start gap-2 text-xs text-amber-950 mt-2">
                  <Camera className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
                  <div className="text-[11px] leading-tight space-y-0.5">
                    <p className="font-extrabold text-amber-950 uppercase tracking-tight">
                      📸 Kirim Bukti Transfer di WhatsApp
                    </p>
                    <p className="text-amber-900">
                      Pelanggan <strong>wajib mengirimkan foto bukti transfer DP/Lunas</strong> di chat WhatsApp admin agar pesanan diverifikasi & diproses sebelum dikirim.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                form="checkout-form"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-neutral-300 text-white font-bold text-xs sm:text-sm rounded-2xl flex items-center justify-center gap-2 shadow-xs transition active:scale-95 cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Menyiapkan Invoice WA...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Lanjut Pesan & Kirim Invoice WA</span>
                  </>
                )}
              </button>

              <p className="text-[10px] text-center text-neutral-500">
                Pesanan akan tercatat di sistem & Anda langsung terhubung ke Chat WhatsApp Admin.
              </p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
