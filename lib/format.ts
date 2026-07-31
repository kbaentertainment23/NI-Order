import { Order, StoreSettings, ShippingCourier } from './types';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function generateInvoiceNumber(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomStr = Math.floor(1000 + Math.random() * 9000).toString();
  return `INV-${dateStr}-${randomStr}`;
}

export interface ShippingOption {
  id: string;
  name: string;
  description: string;
  cost: number;
  isFree: boolean;
  badge?: string;
}

/**
 * Calculates simple, straightforward Singaraja shipping options
 */
export function calculateShippingOptions(
  subtotal: number,
  settings: StoreSettings
): ShippingOption[] {
  const threshold = settings.freeShippingThreshold ?? 300000;
  const isFree = subtotal >= threshold;
  const singarajaFee = settings.singarajaShippingFee ?? 15000;

  return [
    {
      id: 'singaraja',
      name: 'Area Singaraja',
      description: isFree
        ? `Gratis Ongkir (Belanja ≥ ${formatRupiah(threshold)})`
        : `Flat Rp 15.000 (Gratis jika belanja ≥ ${formatRupiah(threshold)})`,
      cost: isFree ? 0 : singarajaFee,
      isFree,
      badge: isFree ? 'GRATIS ONGKIR' : 'Singaraja Flat 15rb',
    },
    {
      id: 'luar_singaraja',
      name: 'Luar Singaraja',
      description: 'Bisa menggunakan Ojol (GoSend/Grab) atau Ekspedisi. Ongkir ditanggung pembeli.',
      cost: 0,
      isFree: false,
      badge: 'Ongkir Ditanggung Pembeli',
    },
    {
      id: 'pickup',
      name: 'Ambil Sendiri di Toko',
      description: 'Ambil langsung di Toko/Galeri Singaraja',
      cost: 0,
      isFree: true,
      badge: 'Bebas Ongkir',
    },
  ];
}

export function calculateShippingFee(
  subtotal: number,
  selectedArea: string,
  settings: StoreSettings
): { shippingCost: number; isFreeShipping: boolean; reason: string; courierName: string } {
  const options = calculateShippingOptions(subtotal, settings);
  const selected = options.find((o) => o.id === selectedArea) || options[0];

  return {
    shippingCost: selected.cost,
    isFreeShipping: selected.isFree,
    reason: selected.isFree
      ? `Gratis Ongkir (${selected.name})`
      : `${selected.name}: ${formatRupiah(selected.cost)}`,
    courierName: selected.name,
  };
}

export function formatWhatsAppPhone(phone: string): string {
  if (!phone) return '6281234567890';
  let clean = phone.replace(/\D/g, '');
  if (clean.startsWith('0')) {
    clean = '62' + clean.slice(1);
  } else if (clean.startsWith('8')) {
    clean = '62' + clean;
  }
  return clean || '6281234567890';
}

export function buildWhatsAppLink(phone: string, text?: string): string {
  const cleanPhone = formatWhatsAppPhone(phone);
  const textParam = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${cleanPhone}${textParam}`;
}

export function buildWhatsAppInvoiceUrl(order: Order, settings: StoreSettings): string {
  const cleanPhone = formatWhatsAppPhone(settings.adminPhone);

  const hasPreOrder = order.items.some((item) => item.isPreOrder);

  const itemsList = order.items
    .map((item, idx) => {
      const poText = item.isPreOrder
        ? `\n   └ ⏳ _Pre-Order (${item.preOrderLeadTime || '7-14 Hari Kerja'})_`
        : '';
      return `${idx + 1}. *${item.name}*${poText}\n   ▫️ ${item.quantity} x ${formatRupiah(item.price)} = *${formatRupiah(item.total)}*`;
    })
    .join('\n\n');

  const formattedDate = new Date(order.createdAt).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const subtotal = order.subtotalAmount ?? order.items.reduce((s, i) => s + i.total, 0);
  const shippingCost = order.shippingCost ?? 0;
  const courierName = order.shippingCourierName || 'Area Singaraja';
  const shippingText = courierName.includes('Luar Singaraja')
    ? 'Ongkir Ditanggung Pembeli (Ojol / Ekspedisi)'
    : shippingCost === 0
    ? `Gratis Ongkir (${courierName})`
    : `${formatRupiah(shippingCost)} (${courierName})`;

  const isDp50 = order.paymentType !== 'full';
  const dpAmt = order.dpAmount ?? Math.ceil(order.totalAmount * 0.5);
  const remAmt = order.remainingAmount ?? (order.totalAmount - dpAmt);

  const paymentBreakdown = isDp50
    ? `💳 *SKEMA PEMBAYARAN (DP 50%):*
• *Uang Muka DP 50%:* *${formatRupiah(dpAmt)}*
• *Sisa Pelunasan:* ${formatRupiah(remAmt)} _(Di-pelunasi saat barang siap dikirim)_`
    : `💳 *SKEMA PEMBAYARAN (LUNAS 100%):*
• *Total Wajib Dibayar:* *${formatRupiah(order.totalAmount)}*`;

  const message = `Halo *${settings.storeName}*,
Saya mau konfirmasi pesanan baru dengan rincian invoice berikut:

━━━━━━━━━━━━━━━━━━━━━
🧾 *INVOICE PESANAN*
━━━━━━━━━━━━━━━━━━━━━
• *No. Invoice:* *${order.invoiceNumber}*
• *Tanggal:* ${formattedDate}${hasPreOrder ? '\n• *Tipe:* ⏳ _Pre-Order (Pesanan Khusus)_' : ''}

👤 *DATA PEMESAN:*
• *Nama:* *${order.customerName}*
• *No. WA:* ${order.customerPhone}
• *Alamat Pengiriman:* ${order.customerAddress}${order.notes ? `\n• *Catatan:* _${order.notes}_` : ''}

━━━━━━━━━━━━━━━━━━━━━
🛍️ *RINCIAN KERAJINAN:*
━━━━━━━━━━━━━━━━━━━━━
${itemsList}

━━━━━━━━━━━━━━━━━━━━━
💰 *RINGKASAN BIAYA:*
━━━━━━━━━━━━━━━━━━━━━
• *Subtotal Produk:* ${formatRupiah(subtotal)}
• *Ongkos Kirim:* ${shippingText}
• *TOTAL KESELURUHAN:* *${formatRupiah(order.totalAmount)}*

${paymentBreakdown}

━━━━━━━━━━━━━━━━━━━━━
🏦 *REKENING PEMBAYARAN:*
━━━━━━━━━━━━━━━━━━━━━
${settings.bankInfo}

━━━━━━━━━━━━━━━━━━━━━
📸 *INSTRUKSI BUKTI TRANSFER:*
1. Silakan lakukan pembayaran ${isDp50 ? `DP 50% (*${formatRupiah(dpAmt)}*)` : `Lunas (*${formatRupiah(order.totalAmount)}*)`} ke rekening di atas.
2. *MOHON KIRIMKAN FOTO BUKTI TRANSFER* di chat ini agar pesanan dapat segera diproses & dikirim.

Terima kasih banyak! 🙏`;

  const encodedText = encodeURIComponent(message);
  return `https://wa.me/${cleanPhone}?text=${encodedText}`;
}

/**
 * Calculate road distance (approx in KM) between two GPS coordinates
 */
export function calculateDistanceFromCoords(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightDist = R * c;
  
  // If straight distance is under 15km, road factor is around 1.2
  const roadFactor = straightDist < 15 ? 1.2 : 1.3;
  const roadDist = Math.round(straightDist * roadFactor);
  return Math.max(1, roadDist);
}

export interface LocationSuggestion {
  displayName: string;
  lat: number;
  lon: number;
}

/**
 * Fetch address recommendations from OpenStreetMap Nominatim for Indonesia
 */
export async function searchAddressNominatim(query: string): Promise<LocationSuggestion[]> {
  if (!query || query.trim().length < 3) return [];
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        query
      )}&countrycodes=id&limit=5&addressdetails=1`,
      { headers: { 'Accept-Language': 'id' } }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.map((item: { display_name: string; lat: string; lon: string }) => ({
      displayName: item.display_name,
      lat: parseFloat(item.lat),
      lon: parseFloat(item.lon),
    }));
  } catch {
    return [];
  }
}

/**
 * Get coordinates for Indonesian cities
 */
export function getCityCoordinates(cityName: string): { lat: number; lng: number } {
  const city = (cityName || '').toLowerCase();
  
  const cityLocations: Record<string, { lat: number; lng: number }> = {
    yogyakarta: { lat: -7.7956, lng: 110.3695 },
    jogja: { lat: -7.7956, lng: 110.3695 },
    sleman: { lat: -7.7156, lng: 110.3552 },
    bantul: { lat: -7.8897, lng: 110.3289 },
    gunungkidul: { lat: -7.9622, lng: 110.6033 },
    wonosari: { lat: -7.9622, lng: 110.6033 },
    kulonprogo: { lat: -7.7766, lng: 110.1581 },
    solo: { lat: -7.5755, lng: 110.8243 },
    surakarta: { lat: -7.5755, lng: 110.8243 },
    klaten: { lat: -7.7058, lng: 110.6025 },
    magelang: { lat: -7.4706, lng: 110.2178 },
    semarang: { lat: -6.9667, lng: 110.4167 },
    jakarta: { lat: -6.2088, lng: 106.8456 },
    jaksel: { lat: -6.2615, lng: 106.8106 },
    jaktim: { lat: -6.2250, lng: 106.9004 },
    jakbar: { lat: -6.1683, lng: 106.7589 },
    jakut: { lat: -6.1384, lng: 106.8640 },
    jakpus: { lat: -6.1805, lng: 106.8284 },
    bogor: { lat: -6.5971, lng: 106.8060 },
    depok: { lat: -6.4025, lng: 106.7942 },
    tangerang: { lat: -6.1783, lng: 106.6319 },
    tangsel: { lat: -6.2886, lng: 106.7179 },
    bekasi: { lat: -6.2383, lng: 106.9756 },
    bandung: { lat: -6.9175, lng: 107.6191 },
    surabaya: { lat: -7.2575, lng: 112.7521 },
    malang: { lat: -7.9666, lng: 112.6326 },
    sidoarjo: { lat: -7.4478, lng: 112.7183 },
    denpasar: { lat: -8.6705, lng: 115.2126 },
    bali: { lat: -8.4095, lng: 115.1889 },
    medan: { lat: 3.5952, lng: 98.6722 },
    makassar: { lat: -5.1477, lng: 119.4327 },
  };

  for (const [key, pos] of Object.entries(cityLocations)) {
    if (city.includes(key)) return pos;
  }

  // Default to Yogyakarta coordinates
  return cityLocations.yogyakarta;
}

/**
 * Build Google Maps directions URL between store origin and customer destination
 */
export function buildGoogleMapsDirectionsUrl(origin: string, destination: string): string {
  const cleanOrigin = encodeURIComponent(origin || 'Yogyakarta');
  const cleanDest = encodeURIComponent(destination || '');
  return `https://www.google.com/maps/dir/?api=1&origin=${cleanOrigin}&destination=${cleanDest}`;
}

/**
 * Automatically estimate shipping distance (in KM) between the store origin location
 * and the customer delivery address based on Indonesian geography and address matching.
 */
export function estimateDistanceKm(storeAddressOrCity: string, customerAddress: string): number {
  if (!customerAddress || customerAddress.trim().length < 3) {
    return 5; // Default fallback distance
  }

  const store = (storeAddressOrCity || 'Yogyakarta').toLowerCase();
  const dest = customerAddress.toLowerCase();

  // 1. Same exact neighborhood, district, or city match
  const storeTokens = store.split(/[\s,.-]+/);
  for (const token of storeTokens) {
    if (token.length >= 4 && dest.includes(token)) {
      return 5; // Local intra-city delivery default
    }
  }

  // Check if both store & customer addresses mention the same city or province
  const cities = ['sleman', 'yogyakarta', 'jogja', 'bantul', 'jakarta', 'bandung', 'surabaya', 'semarang', 'solo', 'depok', 'tangerang', 'bekasi', 'bogor', 'denpasar', 'malang'];
  for (const c of cities) {
    if (store.includes(c) && dest.includes(c)) {
      return 7; // Same city local delivery
    }
  }

  const originPos = getCityCoordinates(store);
  const destPos = getCityCoordinates(dest);

  // If destination matched a city
  if (destPos) {
    const calc = calculateDistanceFromCoords(originPos.lat, originPos.lng, destPos.lat, destPos.lng);
    return Math.max(2, calc);
  }

  // Fallback: Default local delivery estimate if unknown street address
  return 8;
}
