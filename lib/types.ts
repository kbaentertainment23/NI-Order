export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  stock: number;
  description: string;
  material: string;
  origin: string;
  imageUrl: string;
  rating: number;
  reviewCount: number;
  isFeatured?: boolean;
  badge?: string;
  imageFit?: 'contain' | 'cover';
  isPreOrder?: boolean;
  preOrderLeadTime?: string;
  createdAt?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
  notes?: string;
  isPreOrder?: boolean;
  preOrderLeadTime?: string;
}

export interface OrderItemSummary {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
  isPreOrder?: boolean;
  preOrderLeadTime?: string;
}

export type ShippingCourier = 'reguler' | 'instant' | 'cargo' | 'pickup';

export interface Order {
  id: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  distanceKm?: number;
  shippingCourier?: ShippingCourier;
  shippingCourierName?: string;
  subtotalAmount?: number;
  shippingCost?: number;
  paymentType?: 'dp50' | 'full';
  dpAmount?: number;
  remainingAmount?: number;
  notes?: string;
  items: OrderItemSummary[];
  totalAmount: number;
  status: 'Menunggu Pembayaran' | 'Diproses' | 'Dikirim' | 'Selesai' | 'Dibatalkan';
  createdAt: number;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  adminPhone: string; // e.g. "6281234567890"
  announcement: string;
  bankInfo: string;
  adminPin: string;
  heroBannerImage?: string;
  logoUrl?: string;
  address?: string;
  originCity?: string;             // e.g. "Singaraja, Bali"
  freeShippingThreshold?: number; // default e.g. 300000
  singarajaShippingFee?: number;  // default 15000
  outsideShippingFee?: number;    // default 25000
  categories?: Category[];        // Dynamic store categories
}

export type Category = {
  id: string;
  name: string;
  icon?: string;
};
