'use client';

import React, { useRef, useState } from 'react';
import { X, Download, Printer, Send, ShieldCheck, Truck, CheckCircle2, FileText, Clock } from 'lucide-react';
import { Order, StoreSettings } from '@/lib/types';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';
import { formatRupiah, buildWhatsAppInvoiceUrl, buildGoogleMapsDirectionsUrl } from '@/lib/format';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface InvoiceModalProps {
  order: Order | null;
  settings: StoreSettings;
  isOpen: boolean;
  onClose: () => void;
}

export function InvoiceModal({ order, settings, isOpen, onClose }: InvoiceModalProps) {
  useLockBodyScroll(isOpen);

  const invoiceRef = useRef<HTMLDivElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  if (!isOpen || !order) return null;

  const subtotal = order.subtotalAmount ?? order.items.reduce((s, i) => s + i.total, 0);
  const shippingCost = order.shippingCost ?? 0;
  const freeThreshold = settings.freeShippingThreshold ?? 300000;
  const isFreeShipping = subtotal >= freeThreshold;
  const hasPreOrder = order.items.some((item) => item.isPreOrder);

  const isDp50 = order.paymentType !== 'full';
  const dpAmt = order.dpAmount ?? Math.ceil(order.totalAmount * 0.5);
  const remAmt = order.remainingAmount ?? (order.totalAmount - dpAmt);

  const formattedDate = new Date(order.createdAt).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleDownloadPdf = async () => {
    if (!invoiceRef.current) return;
    setIsGeneratingPdf(true);
    try {
      const element = invoiceRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`INVOICE_${order.invoiceNumber}.pdf`);
    } catch (err) {
      console.error('Error generating PDF:', err);
      alert('Gagal mengunduh PDF, silakan gunakan tombol Cetak.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const waUrl = buildWhatsAppInvoiceUrl(order, settings);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-neutral-900/80 backdrop-blur-sm overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-neutral-200 overflow-hidden flex flex-col max-h-[92vh] print:max-h-none print:shadow-none print:border-none print:rounded-none">
        
        {/* Modal Top Bar - Hidden in Print */}
        <div className="p-4 sm:p-5 bg-neutral-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-bold">Invoice Pesanan Resmi</h3>
              <p className="text-[11px] text-neutral-400"># {order.invoiceNumber}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-neutral-800 text-neutral-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Toolbar - Hidden in Print */}
        <div className="bg-neutral-100 p-3 px-4 sm:px-6 border-b border-neutral-200 flex items-center justify-between gap-2 flex-wrap print:hidden">
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>{isGeneratingPdf ? 'Membuat PDF...' : 'Download PDF'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="bg-white hover:bg-neutral-200/80 text-neutral-800 text-xs font-semibold px-3 py-2 rounded-xl border border-neutral-300 transition flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-neutral-600" />
              <span className="hidden sm:inline">Cetak</span>
            </button>
          </div>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Kirim via WA</span>
          </a>
        </div>

        {/* Scrollable Printable Invoice Content */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-neutral-800" ref={invoiceRef}>
          
          {/* Header Store & Invoice Metadata */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b border-neutral-200 pb-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="bg-amber-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                  OFFICIAL INVOICE
                </span>
                <span className="text-xs text-neutral-500 font-medium">| {settings.storeName}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-neutral-900 tracking-tight">
                {settings.storeName}
              </h1>
              <p className="text-xs text-neutral-600 italic max-w-sm">
                {settings.tagline}
              </p>
              {settings.address && (
                <p className="text-[11px] text-neutral-500 pt-1">
                  📍 {settings.address}
                </p>
              )}
            </div>

            <div className="text-left sm:text-right bg-neutral-50 p-4 rounded-2xl border border-neutral-200/80 w-full sm:w-auto">
              <p className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Nomor Invoice</p>
              <p className="text-base font-extrabold text-neutral-900 font-mono">{order.invoiceNumber}</p>
              <p className="text-[11px] text-neutral-500 mt-1">Tanggal: {formattedDate}</p>
              <div className="mt-2 inline-block">
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>{order.status}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Customer & Shipping Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-neutral-50 p-4 sm:p-5 rounded-2xl border border-neutral-200/80 text-xs">
            <div>
              <p className="font-bold text-neutral-400 uppercase tracking-wider text-[10px] mb-1">
                Tujuan Pengiriman / Pemesan:
              </p>
              <p className="font-bold text-neutral-900 text-sm">{order.customerName}</p>
              <p className="text-neutral-600 font-mono mt-0.5">📞 {order.customerPhone}</p>
              <p className="text-neutral-700 mt-1 leading-relaxed">📍 {order.customerAddress}</p>
              <div className="mt-2 print:hidden">
                <a
                  href={buildGoogleMapsDirectionsUrl(
                    settings.originCity || settings.address || 'Yogyakarta',
                    order.customerAddress
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-200 transition"
                >
                  <span>🗺️ Buka Rute Google Maps</span>
                </a>
              </div>
              {order.notes && (
                <p className="text-neutral-500 italic mt-2 bg-white p-2 rounded-lg border border-neutral-200/60">
                  &quot;{order.notes}&quot;
                </p>
              )}
            </div>

            <div className="border-t sm:border-t-0 sm:border-l border-neutral-200 pt-3 sm:pt-0 sm:pl-4 space-y-2">
              <p className="font-bold text-neutral-400 uppercase tracking-wider text-[10px]">
                Informasi Pengiriman & Ongkir:
              </p>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Opsi Pengiriman:</span>
                  <span className="font-bold text-neutral-900">{order.shippingCourierName || 'Area Singaraja'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Ketentuan Gratis Ongkir Singaraja:</span>
                  <span className="font-bold text-neutral-900">Minimum Rp {formatRupiah(freeThreshold)}</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-neutral-200/60">
                  <span className="text-neutral-600 font-medium">Status / Biaya Ongkir:</span>
                  {isFreeShipping ? (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-200">
                      GRATIS ONGKIR
                    </span>
                  ) : shippingCost === 0 ? (
                    <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded border border-amber-200">
                      Ongkir Ditanggung Pembeli
                    </span>
                  ) : (
                    <span className="text-neutral-900 font-bold">
                      {formatRupiah(shippingCost)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Pre-Order Warning Note if applicable */}
          {hasPreOrder && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-amber-950">Catatan Produk Pre-Order (PO):</p>
                <p className="mt-0.5 text-amber-800">
                  Pesanan ini mengandung barang buatan tangan khusus yang dibuat oleh pengrajin lokal. Proses pengiriman akan disesuaikan setelah masa pengerjaan selesai.
                </p>
              </div>
            </div>
          )}

          {/* Table of Ordered Items */}
          <div>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-neutral-900 text-white">
                  <th className="p-3 rounded-l-xl font-bold">No</th>
                  <th className="p-3 font-bold">Nama Produk Kerajinan</th>
                  <th className="p-3 text-center font-bold">Harga Satuan</th>
                  <th className="p-3 text-center font-bold">Qty</th>
                  <th className="p-3 text-right rounded-r-xl font-bold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {order.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-neutral-50/50">
                    <td className="p-3 text-neutral-400 font-mono text-center">{idx + 1}</td>
                    <td className="p-3">
                      <p className="font-bold text-neutral-900">{item.name}</p>
                      {item.isPreOrder && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded mt-0.5">
                          <Clock className="w-2.5 h-2.5 text-amber-700" />
                          <span>PO ({item.preOrderLeadTime || '7-14 hari'})</span>
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-center text-neutral-700 font-mono">
                      {formatRupiah(item.price)}
                    </td>
                    <td className="p-3 text-center font-bold text-neutral-900">{item.quantity}</td>
                    <td className="p-3 text-right font-extrabold text-neutral-900 font-mono">
                      {formatRupiah(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary Totals Breakdown */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 pt-2 border-t border-neutral-200">
            <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-200/80 text-xs space-y-1 max-w-xs w-full">
              <p className="font-bold text-neutral-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Instruksi Pembayaran:</span>
              </p>
              <p className="text-neutral-600 text-[11px] leading-relaxed pt-1">
                {settings.bankInfo}
              </p>
            </div>

            <div className="w-full sm:w-72 space-y-2 text-xs">
              <div className="flex justify-between text-neutral-600">
                <span>Subtotal Produk:</span>
                <span className="font-semibold text-neutral-900 font-mono">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-neutral-500" /> Biaya Ongkir:
                </span>
                <span className="font-semibold text-neutral-900 font-mono">
                  {isFreeShipping ? 'Rp 0 (Gratis)' : formatRupiah(shippingCost)}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm font-bold text-neutral-900 border-t border-neutral-200 pt-1.5">
                <span>Total Keseluruhan:</span>
                <span className="text-neutral-900 font-mono font-extrabold">{formatRupiah(order.totalAmount)}</span>
              </div>

              {isDp50 ? (
                <div className="bg-amber-100/90 border border-amber-300 rounded-xl p-2.5 space-y-1 mt-2">
                  <div className="flex justify-between items-center text-xs font-extrabold text-amber-950">
                    <span>👉 DP 50% (Wajib Dibayar):</span>
                    <span className="text-emerald-800 font-mono text-sm">{formatRupiah(dpAmt)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-amber-900 pt-0.5 border-t border-amber-200/80">
                    <span>Sisa Pelunasan:</span>
                    <span className="font-mono font-bold">{formatRupiah(remAmt)}</span>
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex justify-between items-center text-xs mt-2">
                  <span className="font-bold text-emerald-950">Tagihan Lunas 100%:</span>
                  <span className="text-emerald-800 font-mono font-extrabold text-sm">{formatRupiah(order.totalAmount)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Footer Signature / Stamp */}
          <div className="border-t border-dashed border-neutral-300 pt-6 flex justify-between items-end text-[11px] text-neutral-500">
            <div>
              <p>Terima kasih atas pesanan Anda!</p>
              <p className="text-neutral-400 text-[10px] mt-0.5">Mendukung Karya Seni & Pengrajin Lokal Indonesia 🇮🇩</p>
            </div>
            <div className="text-center space-y-1">
              <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Hormat Kami,</p>
              <div className="h-8 border-b border-neutral-300 w-32 mx-auto"></div>
              <p className="font-bold text-neutral-800">{settings.storeName}</p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
