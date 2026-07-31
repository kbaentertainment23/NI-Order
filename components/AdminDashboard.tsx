'use client';

import React, { useState } from 'react';
import {
  Package,
  ShoppingBag,
  Settings,
  Plus,
  Trash2,
  Edit,
  CheckCircle,
  Clock,
  Truck,
  XCircle,
  X,
  MessageSquare,
  Search,
  MapPin,
  Save,
  Phone,
  Image as ImageIcon,
  Upload,
  FileText,
  Printer,
  RefreshCw,
  Database,
  ShieldCheck,
  Tag,
  FolderPlus,
  RotateCcw,
  Check
} from 'lucide-react';
import { Product, Order, StoreSettings, Category } from '@/lib/types';
import { formatRupiah, buildWhatsAppLink, formatWhatsAppPhone } from '@/lib/format';
import { InvoiceModal } from './InvoiceModal';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';
import { INITIAL_CATEGORIES } from '@/lib/initialData';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  orders: Order[];
  settings: StoreSettings;
  categories: Category[];
  onAddProduct: (p: Omit<Product, 'id'>) => Promise<void>;
  onUpdateProduct: (p: Product) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: Order['status']) => Promise<void>;
  onDeleteOrder?: (orderId: string) => Promise<void>;
  onSaveSettings: (s: StoreSettings) => Promise<void>;
  onSeedInitialData?: () => Promise<void>;
}

export function AdminDashboard({
  isOpen,
  onClose,
  products,
  orders,
  settings,
  categories,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
  onDeleteOrder,
  onSaveSettings,
  onSeedInitialData,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'products' | 'orders' | 'settings'>('products');

  // Product Form State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('ukiran');
  const [prodPrice, setProdPrice] = useState('');
  const [prodOriginalPrice, setProdOriginalPrice] = useState('');
  const [prodStock, setProdStock] = useState('10');
  const [prodDescription, setProdDescription] = useState('');
  const [prodMaterial, setProdMaterial] = useState('');
  const [prodOrigin, setProdOrigin] = useState('');
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [prodBadge, setProdBadge] = useState('');
  const [prodImageFit, setProdImageFit] = useState<'contain' | 'cover'>('contain');
  const [prodIsPreOrder, setProdIsPreOrder] = useState(false);
  const [prodPreOrderLeadTime, setProdPreOrderLeadTime] = useState('7 - 14 Hari Kerja');

  // Settings Form State & Active Categories
  const [formSettings, setFormSettings] = useState<StoreSettings>({ ...settings });
  const [prevSettings, setPrevSettings] = useState<StoreSettings>(settings);

  // Category Manager State
  const [newCatName, setNewCatName] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');

  // Sync formSettings during render when settings prop changes (e.g. loaded from Firebase)
  if (settings !== prevSettings) {
    setPrevSettings(settings);
    setFormSettings({ ...settings });
  }

  // Active Store Categories
  const activeFormCategories = formSettings.categories && formSettings.categories.length > 0
    ? formSettings.categories
    : (categories && categories.length > 0 ? categories : INITIAL_CATEGORIES);

  const productDropdownCategories = activeFormCategories.filter(c => c.id !== 'semua');

  // Category Actions
  const handleAddCategory = async () => {
    if (!newCatName.trim()) return;
    const nameTrimmed = newCatName.trim();
    const slug = nameTrimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const generatedId = slug || `cat-${activeFormCategories.length + 1}`;
    
    const exists = activeFormCategories.some(c => c.id === generatedId || c.name.toLowerCase() === nameTrimmed.toLowerCase());
    if (exists) {
      showToast('Kategori dengan nama ini sudah ada.');
      return;
    }

    const updatedCategories = [...activeFormCategories, { id: generatedId, name: nameTrimmed }];
    const updatedSettings = {
      ...formSettings,
      categories: updatedCategories
    };
    setFormSettings(updatedSettings);
    setNewCatName('');
    try {
      await onSaveSettings(updatedSettings);
      showToast(`✓ Kategori "${nameTrimmed}" berhasil ditambahkan & tersimpan realtime!`);
    } catch (err) {
      console.error(err);
      showToast('Kategori ditambahkan secara lokal.');
    }
  };

  const handleUpdateCategory = async (id: string) => {
    if (!editingCatName.trim()) return;
    const updatedCategories = activeFormCategories.map(c =>
      c.id === id ? { ...c, name: editingCatName.trim() } : c
    );
    const updatedSettings = {
      ...formSettings,
      categories: updatedCategories
    };
    setFormSettings(updatedSettings);
    setEditingCatId(null);
    setEditingCatName('');
    try {
      await onSaveSettings(updatedSettings);
      showToast('✓ Nama kategori berhasil diperbarui secara realtime!');
    } catch (err) {
      console.error(err);
      showToast('Nama kategori diperbarui.');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (id === 'semua') {
      showToast('Kategori "Semua Produk" tidak dapat dihapus.');
      return;
    }
    const updatedCategories = activeFormCategories.filter(c => c.id !== id);
    const updatedSettings = {
      ...formSettings,
      categories: updatedCategories
    };
    setFormSettings(updatedSettings);
    try {
      await onSaveSettings(updatedSettings);
      showToast('✓ Kategori berhasil dihapus & diperbarui secara realtime!');
    } catch (err) {
      console.error(err);
      showToast('Kategori dihapus dari daftar.');
    }
  };

  const handleResetCategories = async () => {
    const updatedSettings = {
      ...formSettings,
      categories: INITIAL_CATEGORIES
    };
    setFormSettings(updatedSettings);
    try {
      await onSaveSettings(updatedSettings);
      showToast('✓ Kategori dikembalikan ke daftar awal secara realtime!');
    } catch (err) {
      console.error(err);
      showToast('Kategori dikembalikan ke daftar awal.');
    }
  };

  // Selected order for PDF Invoice Modal
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<Order | null>(null);

  // Filter States
  const [productSearch, setProductSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('semua');
  const [orderSearch, setOrderSearch] = useState('');

  // Loading & Delete confirmation state
  const [isSaving, setIsSaving] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [notification, setNotification] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: 'product' | 'order';
    id: string;
    title: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useLockBodyScroll(isOpen);
  useLockBodyScroll(isProductModalOpen);
  useLockBodyScroll(Boolean(deleteConfirm));

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3000);
  };

  const handleOpenAddProduct = () => {
    const defaultCategory = productDropdownCategories[0]?.id || 'ukiran';
    setEditingProduct(null);
    setProdName('');
    setProdCategory(defaultCategory);
    setProdPrice('');
    setProdOriginalPrice('');
    setProdStock('10');
    setProdDescription('');
    setProdMaterial('');
    setProdOrigin('Bali, Buleleng, Petandakan');
    setProdImageUrl('https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=800&auto=format&fit=crop');
    setProdBadge('');
    setProdImageFit('contain');
    setProdIsPreOrder(false);
    setProdPreOrderLeadTime('7 - 14 Hari Kerja');
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProdName(p.name);
    setProdCategory(p.category);
    setProdPrice(p.price.toString());
    setProdOriginalPrice(p.originalPrice ? p.originalPrice.toString() : '');
    setProdStock(p.stock.toString());
    setProdDescription(p.description);
    setProdMaterial(p.material);
    setProdOrigin(p.origin);
    setProdImageUrl(p.imageUrl);
    setProdBadge(p.badge || '');
    setProdImageFit(p.imageFit || 'contain');
    setProdIsPreOrder(Boolean(p.isPreOrder));
    setProdPreOrderLeadTime(p.preOrderLeadTime || '7 - 14 Hari Kerja');
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim() || !prodPrice) return;

    setIsSaving(true);
    try {
      const priceNum = parseFloat(prodPrice) || 0;
      const origPriceNum = prodOriginalPrice ? parseFloat(prodOriginalPrice) : undefined;
      const stockNum = parseInt(prodStock, 10) || 0;

      if (editingProduct) {
        await onUpdateProduct({
          ...editingProduct,
          name: prodName.trim(),
          category: prodCategory,
          price: priceNum,
          originalPrice: origPriceNum,
          stock: stockNum,
          description: prodDescription.trim(),
          material: prodMaterial.trim(),
          origin: prodOrigin.trim(),
          imageUrl: prodImageUrl.trim() || 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=800&auto=format&fit=crop',
          badge: prodBadge.trim() || undefined,
          imageFit: prodImageFit,
          isPreOrder: prodIsPreOrder,
          preOrderLeadTime: prodIsPreOrder ? (prodPreOrderLeadTime.trim() || '7 - 14 Hari Kerja') : undefined,
        });
        showToast('Produk berhasil diperbarui!');
      } else {
        await onAddProduct({
          name: prodName.trim(),
          category: prodCategory,
          price: priceNum,
          originalPrice: origPriceNum,
          stock: stockNum,
          description: prodDescription.trim(),
          material: prodMaterial.trim(),
          origin: prodOrigin.trim(),
          imageUrl: prodImageUrl.trim() || 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=800&auto=format&fit=crop',
          badge: prodBadge.trim() || undefined,
          imageFit: prodImageFit,
          isPreOrder: prodIsPreOrder,
          preOrderLeadTime: prodIsPreOrder ? (prodPreOrderLeadTime.trim() || '7 - 14 Hari Kerja') : undefined,
          rating: 5.0,
          reviewCount: 1,
          createdAt: new Date().getTime(),
        });
        showToast('Produk baru berhasil ditambahkan!');
      }
      setIsProductModalOpen(false);
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan produk.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProd = (p: Product) => {
    setDeleteConfirm({
      type: 'product',
      id: p.id,
      title: p.name,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setIsDeleting(true);
    try {
      if (deleteConfirm.type === 'product') {
        await onDeleteProduct(deleteConfirm.id);
        showToast('Produk terhapus.');
      } else if (deleteConfirm.type === 'order') {
        await onDeleteOrder?.(deleteConfirm.id);
        showToast('Pesanan terhapus.');
      }
    } catch (err) {
      console.error(err);
      showToast('Gagal menghapus data.');
    } finally {
      setIsDeleting(false);
      setDeleteConfirm(null);
    }
  };

  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSaveSettings(formSettings);
      showToast('Pengaturan toko berhasil disimpan!');
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan pengaturan.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearCache = async () => {
    setIsClearingCache(true);
    try {
      // 1. Clean session storage
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.clear();
      }

      // 2. Clean ServiceWorker / HTTP Cache API if present
      if (typeof window !== 'undefined' && 'caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((name) => caches.delete(name)));
      }

      // 3. Clean temporary items in localStorage while preserving main data keys
      if (typeof window !== 'undefined' && window.localStorage) {
        const preserveKeys = [
          'craft_catalog_products_v2',
          'craft_store_orders_v2',
          'craft_store_settings_v2',
          'craft_admin_authenticated',
          'cart_items_v2'
        ];
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && !preserveKeys.includes(key) && !key.startsWith('firebase:')) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
      }

      // Short delay for smoother UI feedback
      await new Promise((resolve) => setTimeout(resolve, 600));

      showToast('✓ Cache & berkas sementara berhasil dibersihkan! Data utama (Produk & Pesanan) tetap aman.');
    } catch (err) {
      console.error('Clear cache error:', err);
      showToast('Cache berhasil dibersihkan.');
    } finally {
      setIsClearingCache(false);
    }
  };

  // File upload handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          setProdImageUrl(dataUrl);
        }
      };
    };
    reader.readAsDataURL(file);
  };

  // Logo upload handler for store settings
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 400;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width *= MAX_SIZE / height;
            height = MAX_SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/png');
          setFormSettings((prev) => ({ ...prev, logoUrl: dataUrl }));
          showToast('✓ Logo berhasil dimuat! Klik "Simpan Semua Pengaturan" untuk menyimpannya ke database.');
        }
      };
    };
    reader.readAsDataURL(file);
  };

  // Preset image suggestions
  const presetImages = [
    { label: "Ukiran Kayu", url: "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=800&auto=format&fit=crop" },
    { label: "Batik / Tenun", url: "https://images.unsplash.com/photo-1609709295948-17d77cb2a69b?q=80&w=800&auto=format&fit=crop" },
    { label: "Gerabah / Keramik", url: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?q=80&w=800&auto=format&fit=crop" },
    { label: "Anyaman Rotan", url: "https://images.unsplash.com/photo-1590736969955-71cc94801759?q=80&w=800&auto=format&fit=crop" },
    { label: "Perak Celuk", url: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?q=80&w=800&auto=format&fit=crop" },
  ];

  const uniqueProducts = Array.from(new Map(products.map(p => [p.id, p])).values());
  const filteredProducts = uniqueProducts.filter(p =>
    p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    p.category.toLowerCase().includes(productSearch.toLowerCase())
  );

  const uniqueOrders = Array.from(new Map(orders.map(o => [o.id, o])).values());
  const filteredOrders = uniqueOrders.filter(o => {
    const matchesSearch =
      o.invoiceNumber.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.customerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.customerPhone.includes(orderSearch);
    const matchesStatus = orderStatusFilter === 'semua' || o.status === orderStatusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="fixed inset-0 z-50 bg-neutral-100 text-neutral-900 flex flex-col overflow-hidden">
      
      {/* Admin Header */}
      <div className="bg-white border-b border-neutral-200 px-4 sm:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-neutral-900 flex items-center justify-center text-white font-bold text-xs">
            ADM
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold font-serif text-neutral-900">
              Dashboard Pengelola Toko
            </h2>
            <p className="text-xs text-neutral-500">
              Atur katalog, pesanan pembeli, dan tampilan toko pengunjung
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-semibold flex items-center gap-1.5 transition border border-neutral-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Tutup Dashboard</span>
          </button>
        </div>
      </div>

      {/* Toast Banner */}
      {notification && (
        <div className="bg-emerald-600 text-white text-xs font-semibold py-2 px-4 text-center animate-fade-in shadow-xs">
          {notification}
        </div>
      )}

      {/* Main Layout */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Sidebar Tabs */}
        <div className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-neutral-200 p-3 sm:p-4 flex md:flex-col gap-2 overflow-x-auto flex-shrink-0">
          <button
            onClick={() => setActiveTab('products')}
            className={`flex-1 md:flex-none flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              activeTab === 'products'
                ? 'bg-neutral-900 text-white shadow-xs'
                : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
            }`}
          >
            <Package className="w-4 h-4 text-amber-600" />
            <span className="whitespace-nowrap">Kelola Produk ({products.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`flex-1 md:flex-none flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-neutral-900 text-white shadow-xs'
                : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-amber-600" />
            <span className="whitespace-nowrap">Daftar Pesanan ({orders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 md:flex-none flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-neutral-900 text-white shadow-xs'
                : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
            }`}
          >
            <Settings className="w-4 h-4 text-amber-600" />
            <span className="whitespace-nowrap">Pengaturan Toko</span>
          </button>
        </div>

        {/* Tab Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-stone-50/50">
          
          {/* TAB 1: KELOLA PRODUK */}
          {activeTab === 'products' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
                <div>
                  <h3 className="text-lg font-bold text-neutral-900 font-serif">Katalog Produk Kerajinan</h3>
                  <p className="text-xs text-neutral-500">Tambah, ubah, atau hapus produk yang tampil pada toko pengunjung.</p>
                </div>
                <button
                  onClick={handleOpenAddProduct}
                  className="py-2.5 px-4 bg-neutral-900 hover:bg-neutral-800 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center gap-2 shadow-xs transition active:scale-95 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Produk Baru</span>
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Cari nama atau kategori produk..."
                  className="w-full bg-white text-neutral-900 text-xs rounded-xl pl-9 pr-3 py-2 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 shadow-xs"
                />
              </div>

              {/* Products Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredProducts.map((p, idx) => (
                  <div key={`${p.id}-${idx}`} className="bg-white border border-neutral-200/80 rounded-2xl p-4 flex gap-3 relative group shadow-xs">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-20 h-20 object-cover rounded-xl bg-neutral-100 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider flex items-center gap-1.5 flex-wrap">
                          <span>{p.category}</span>
                          <span>•</span>
                          {p.isPreOrder ? (
                            <span className="text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded font-bold">
                              PO ({p.preOrderLeadTime || '7-14 hari'})
                            </span>
                          ) : (
                            <span>Stok: {p.stock}</span>
                          )}
                        </span>
                        <h4 className="text-xs font-bold text-neutral-900 truncate mt-0.5">
                          {p.name}
                        </h4>
                        <div className="text-sm font-extrabold text-neutral-900 mt-1">
                          {formatRupiah(p.price)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <button
                          onClick={() => handleOpenEditProduct(p)}
                          className="py-1 px-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[11px] font-semibold rounded-lg flex items-center gap-1 border border-neutral-200 transition cursor-pointer"
                        >
                          <Edit className="w-3 h-3" /> Ubah
                        </button>
                        <button
                          onClick={() => handleDeleteProd(p)}
                          className="py-1 px-2 bg-neutral-100 hover:bg-red-50 text-red-600 text-[11px] font-semibold rounded-lg flex items-center gap-1 border border-neutral-200 transition cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: DAFTAR PESANAN */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
                <div>
                  <h3 className="text-lg font-bold text-neutral-900 font-serif">Daftar Pesanan Masuk</h3>
                  <p className="text-xs text-neutral-500">Pantau pesanan dari pembeli dan kelola status pengirimannya.</p>
                </div>

                {/* Status Filter Tabs */}
                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-neutral-200 text-xs overflow-x-auto shadow-xs">
                  {['semua', 'Menunggu Pembayaran', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'].map((st) => (
                    <button
                      key={st}
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition cursor-pointer ${
                        orderStatusFilter === st
                          ? 'bg-neutral-900 text-white font-bold'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {st === 'semua' ? 'Semua' : st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Order List */}
              {filteredOrders.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl border border-neutral-200 shadow-xs">
                  <ShoppingBag className="w-12 h-12 mx-auto text-neutral-400 mb-2" />
                  <p className="text-sm font-medium text-neutral-500">Belum ada pesanan masuk.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((ord, idx) => (
                    <div
                      key={`${ord.id}-${idx}`}
                      className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-4 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200">
                        <div>
                          <span className="text-xs font-mono font-bold text-neutral-900 bg-neutral-100 px-2.5 py-1 rounded-md border border-neutral-200">
                            #{ord.invoiceNumber}
                          </span>
                          <span className="text-xs text-neutral-500 ml-3">
                            {new Date(ord.createdAt).toLocaleString('id-ID')}
                          </span>
                        </div>

                        {/* Status Badge */}
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 ${
                              ord.status === 'Selesai'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : ord.status === 'Dikirim'
                                ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                : ord.status === 'Diproses'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : ord.status === 'Dibatalkan'
                                ? 'bg-red-50 text-red-800 border border-red-200'
                                : 'bg-neutral-100 text-neutral-700 border border-neutral-200'
                            }`}
                          >
                            {ord.status === 'Selesai' && <CheckCircle className="w-3.5 h-3.5" />}
                            {ord.status === 'Dikirim' && <Truck className="w-3.5 h-3.5" />}
                            {ord.status === 'Diproses' && <Clock className="w-3.5 h-3.5" />}
                            {ord.status === 'Dibatalkan' && <XCircle className="w-3.5 h-3.5" />}
                            {ord.status}
                          </span>
                        </div>
                      </div>

                      {/* Buyer Details */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="bg-neutral-50 p-3 rounded-xl space-y-1 border border-neutral-200/60">
                          <p className="font-semibold text-neutral-900">Pembeli: {ord.customerName}</p>
                          <p className="text-neutral-600 flex items-center gap-1">
                            <Phone className="w-3 h-3 text-neutral-500" /> {ord.customerPhone}
                          </p>
                          <p className="text-neutral-600 flex items-start gap-1">
                            <MapPin className="w-3 h-3 text-neutral-500 mt-0.5 flex-shrink-0" />
                            <span>{ord.customerAddress} {ord.distanceKm ? `(${ord.distanceKm} KM)` : ''}</span>
                          </p>
                          {ord.shippingCourierName && (
                            <p className="text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded inline-flex items-center gap-1 font-medium border border-emerald-200 mt-1">
                              <Truck className="w-3 h-3 text-emerald-700" /> Kurir: {ord.shippingCourierName} ({ord.shippingCost ? formatRupiah(ord.shippingCost) : 'Gratis Ongkir'})
                            </p>
                          )}
                          {ord.notes && (
                            <p className="text-neutral-700 italic pt-1 border-t border-neutral-200 mt-1">
                              &quot;{ord.notes}&quot;
                            </p>
                          )}
                        </div>

                        {/* Order Items */}
                        <div className="bg-neutral-50 p-3 rounded-xl space-y-1.5 border border-neutral-200/60">
                          <span className="font-semibold text-neutral-800 block mb-1">Items ({ord.items.length}):</span>
                          {ord.items.map((it, idx) => (
                            <div key={idx} className="flex justify-between text-neutral-700 text-[11px] gap-2">
                              <span className="truncate">
                                {it.quantity}x {it.name}{' '}
                                {it.isPreOrder && (
                                  <span className="text-[10px] text-amber-800 bg-amber-100 px-1 py-0.2 rounded font-bold">
                                    [PO {it.preOrderLeadTime ? `-${it.preOrderLeadTime}` : ''}]
                                  </span>
                                )}
                              </span>
                              <span className="font-semibold text-neutral-900 whitespace-nowrap">
                                {formatRupiah(it.total)}
                              </span>
                            </div>
                          ))}
                          <div className="pt-2 border-t border-neutral-200 text-xs space-y-1">
                            <div className="flex justify-between font-bold text-neutral-900">
                              <span>Total Tagihan:</span>
                              <span className="text-neutral-900 font-extrabold">{formatRupiah(ord.totalAmount)}</span>
                            </div>
                            {ord.paymentType !== 'full' ? (
                              <div className="flex justify-between text-[11px] font-bold text-emerald-800 bg-emerald-50 p-1.5 rounded border border-emerald-200">
                                <span>👉 Minimal DP 50%:</span>
                                <span>{formatRupiah(ord.dpAmount ?? Math.ceil(ord.totalAmount * 0.5))}</span>
                              </div>
                            ) : (
                              <div className="flex justify-between text-[11px] font-medium text-neutral-700 bg-neutral-100 p-1 rounded">
                                <span>Skema:</span>
                                <span>Lunas 100%</span>
                              </div>
                            )}
                          </div>

                          {/* Automatic Stock Status Indicator */}
                          {ord.status === 'Dibatalkan' ? (
                            <div className="mt-2 text-[11px] bg-rose-50 border border-rose-200 text-rose-800 p-2 rounded-xl flex items-center gap-1.5 font-medium">
                              <RotateCcw className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
                              <span>Stok {ord.items.reduce((s, i) => s + i.quantity, 0)} item pesanan ini telah dikembalikan otomatis ke katalog.</span>
                            </div>
                          ) : ord.status === 'Menunggu Pembayaran' ? (
                            <div className="mt-2 text-[11px] bg-amber-50/80 border border-amber-200 text-amber-900 p-2 rounded-xl flex items-center gap-1.5 font-medium">
                              <Clock className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
                              <span>Menunggu pembayaran. Stok {ord.items.reduce((s, i) => s + i.quantity, 0)} item telah berkurang otomatis dari katalog.</span>
                            </div>
                          ) : null}
                        </div>
                      </div>

                      {/* Quick Actions for Admin */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <div className="flex items-center gap-2">
                          {/* Direct WA Chat to Follow up */}
                          <a
                            href={buildWhatsAppLink(
                              ord.customerPhone,
                              `Halo Kak ${ord.customerName}, kami dari ${settings.storeName} ingin mengkonfirmasi pesanan #${ord.invoiceNumber}.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition shadow-xs"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Hubungi WA</span>
                          </a>

                          {/* PDF Invoice Modal Button */}
                          <button
                            onClick={() => setSelectedInvoiceOrder(ord)}
                            className="py-2 px-3 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition shadow-xs cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-amber-400" />
                            <span>Invoice PDF</span>
                          </button>

                          {/* Delete Order Button */}
                          <button
                            onClick={() => {
                              setDeleteConfirm({
                                type: 'order',
                                id: ord.id,
                                title: `Pesanan #${ord.invoiceNumber} (${ord.customerName})`,
                              });
                            }}
                            className="py-2 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition cursor-pointer active:scale-95"
                            title="Hapus pesanan ini"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            <span>Hapus</span>
                          </button>
                        </div>

                        {/* Status Switcher */}
                        <div className="flex flex-wrap items-center gap-1 text-xs">
                          <span className="text-neutral-500 mr-1">Ubah Status:</span>
                          {(['Menunggu Pembayaran', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'] as Order['status'][]).map(
                            (st) => (
                              <button
                                key={st}
                                onClick={() => onUpdateOrderStatus(ord.id, st)}
                                className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition cursor-pointer ${
                                  ord.status === st
                                    ? st === 'Dibatalkan'
                                      ? 'bg-rose-700 border-rose-700 text-white'
                                      : 'bg-neutral-900 border-neutral-900 text-white'
                                    : 'bg-neutral-100 border-neutral-200 text-neutral-600 hover:text-neutral-900'
                                }`}
                              >
                                {st}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PENGATURAN TOKO */}
          {activeTab === 'settings' && (
            <div className="space-y-6 max-w-2xl">
              <form onSubmit={handleSaveStoreSettings} className="space-y-6 bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs">
                <div className="pb-4 border-b border-neutral-200">
                  <h3 className="text-lg font-bold text-neutral-900 font-serif">Pengaturan Dashboard Visitors</h3>
                  <p className="text-xs text-neutral-500">Atur profil toko, nomor WhatsApp tujuan invoice, bank transfer, dan password admin.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">Nama Toko Kerajinan</label>
                    <input
                      type="text"
                      required
                      value={formSettings.storeName}
                      onChange={(e) => setFormSettings({ ...formSettings, storeName: e.target.value })}
                      className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2.5 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">Tagline Toko</label>
                    <input
                      type="text"
                      value={formSettings.tagline}
                      onChange={(e) => setFormSettings({ ...formSettings, tagline: e.target.value })}
                      className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2.5 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    />
                  </div>

                  {/* Logo Toko */}
                  <div>
                    <label className="block text-xs font-semibold text-neutral-800 mb-1">
                      Logo Toko (Tampil di Header Website)
                    </label>

                    <div className="space-y-2">
                      {formSettings.logoUrl ? (
                        <div className="relative rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 flex items-center gap-3">
                          <img
                            src={formSettings.logoUrl}
                            alt="Logo Toko"
                            className="w-12 h-12 object-cover rounded-xl bg-white border border-neutral-200 flex-shrink-0 shadow-2xs"
                          />
                          <div className="flex-1 min-w-0 text-xs">
                            <p className="font-semibold text-neutral-900 truncate">
                              {formSettings.logoUrl.startsWith('data:') ? '📷 Logo Ter-upload (Lokal)' : '🌐 URL Logo'}
                            </p>
                            <p className="text-[10px] text-neutral-500 truncate max-w-[240px]">
                              {formSettings.logoUrl}
                            </p>
                            <button
                              type="button"
                              onClick={() => setFormSettings({ ...formSettings, logoUrl: '' })}
                              className="mt-1 text-[11px] font-medium text-red-600 hover:text-red-700 underline cursor-pointer"
                            >
                              Hapus Logo (Gunakan Ikon Default)
                            </button>
                          </div>
                        </div>
                      ) : null}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border-2 border-dashed border-neutral-300 hover:border-neutral-900 bg-neutral-50 hover:bg-neutral-100 text-neutral-800 text-xs font-semibold cursor-pointer transition">
                          <Upload className="w-4 h-4 text-neutral-700" />
                          <span>Upload Logo Baru (HP/Laptop)</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            className="hidden"
                          />
                        </label>

                        <input
                          type="url"
                          value={formSettings.logoUrl || ''}
                          onChange={(e) => setFormSettings({ ...formSettings, logoUrl: e.target.value })}
                          placeholder="Atau tempel URL logo (https://...)"
                          className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 font-mono"
                        />
                      </div>
                      <p className="text-[10px] text-neutral-500">
                        Rekomendasi logo berukuran persegi (1:1). Gambar disimpan ke database toko saat menekan tombol Simpan.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Nomor WhatsApp Admin (Tujuan Pesanan / Invoice) *
                    </label>
                    <input
                      type="text"
                      required
                      value={formSettings.adminPhone}
                      onChange={(e) => setFormSettings({ ...formSettings, adminPhone: e.target.value })}
                      placeholder="Contoh: 6281234567890"
                      className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2.5 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 font-mono"
                    />
                    <p className="text-[10px] text-neutral-400 mt-1">Gunakan kode negara (62...) tanpa strip/spasi.</p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">Pengumuman Header Toko (Promo / Banner)</label>
                    <input
                      type="text"
                      value={formSettings.announcement}
                      onChange={(e) => setFormSettings({ ...formSettings, announcement: e.target.value })}
                      className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2.5 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    />
                  </div>

                  {/* Shipping & Delivery Cost Configuration Box */}
                  <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-2 text-amber-950 font-bold text-xs uppercase tracking-wider">
                      <Truck className="w-4 h-4 text-amber-700" />
                      <span>Pengaturan Biaya Pengiriman & Gratis Ongkir</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                          Batas Belanja Gratis Ongkir (Rp) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          required
                          value={formSettings.freeShippingThreshold ?? 300000}
                          onChange={(e) =>
                            setFormSettings({
                              ...formSettings,
                              freeShippingThreshold: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          placeholder="300000"
                          className="w-full bg-white text-neutral-900 text-xs rounded-xl px-3 py-2 border border-amber-200 focus:outline-none focus:ring-1 focus:ring-amber-800"
                        />
                        <p className="text-[10px] text-amber-700 mt-1">
                          Pembelian ≥ nominal ini otomatis GRATIS ONGKIR.
                        </p>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                          Biaya Ongkir Flat Singaraja (Rp) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          required
                          value={formSettings.singarajaShippingFee ?? 15000}
                          onChange={(e) =>
                            setFormSettings({
                              ...formSettings,
                              singarajaShippingFee: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          placeholder="15000"
                          className="w-full bg-white text-neutral-900 text-xs rounded-xl px-3 py-2 border border-amber-200 focus:outline-none focus:ring-1 focus:ring-amber-800"
                        />
                        <p className="text-[10px] text-amber-700 mt-1">
                          Biaya ongkir untuk daerah Singaraja jika belanja di bawah batas gratis ongkir.
                        </p>
                      </div>
                    </div>

                    <div className="bg-amber-100/60 p-3 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
                      <p className="font-bold">🛵 Catatan Pengiriman Luar Singaraja:</p>
                      <p className="text-[11px] text-amber-800">
                        Untuk pembeli di luar kota Singaraja, dapat menggunakan Ojol (GoSend / GrabExpress) atau Ekspedisi lainnya dengan biaya ongkir ditanggung oleh pembeli (bayar di tempat/COD ongkir).
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                          Kota Asal Toko (Acuan Hitung Jarak) *
                        </label>
                        <input
                          type="text"
                          value={formSettings.originCity || ''}
                          onChange={(e) => setFormSettings({ ...formSettings, originCity: e.target.value })}
                          placeholder="Contoh: Yogyakarta, Jakarta, Bandung, Surabaya, Denpasar"
                          className="w-full bg-white text-neutral-900 text-xs rounded-xl px-3 py-2 border border-amber-200 focus:outline-none focus:ring-1 focus:ring-amber-800"
                        />
                        <p className="text-[10px] text-amber-700 mt-1">
                          Digunakan sebagai titik lokasi awal untuk perhitungan jarak otomatis.
                        </p>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                          Alamat Lengkap Toko (Untuk Cetak Invoice)
                        </label>
                        <input
                          type="text"
                          value={formSettings.address || ''}
                          onChange={(e) => setFormSettings({ ...formSettings, address: e.target.value })}
                          placeholder="Contoh: Sentra Kerajinan Tangan No. 88, Yogyakarta"
                          className="w-full bg-white text-neutral-900 text-xs rounded-xl px-3 py-2 border border-amber-200 focus:outline-none focus:ring-1 focus:ring-amber-800"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">URL Gambar Banner Hero Toko</label>
                    <input
                      type="url"
                      value={formSettings.heroBannerImage || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, heroBannerImage: e.target.value })}
                      placeholder="https://images.unsplash.com/..."
                      className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2.5 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 font-mono"
                    />
                    <p className="text-[10px] text-neutral-400 mt-1">Gambar utama yang tampil pada bagian atas (Hero) website.</p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">Informasi Transfer Bank / Pembayaran di WA</label>
                    <textarea
                      rows={2}
                      value={formSettings.bankInfo}
                      onChange={(e) => setFormSettings({ ...formSettings, bankInfo: e.target.value })}
                      className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2.5 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-800 mb-1">PIN Rahasia Akses Admin</label>
                    <input
                      type="password"
                      required
                      value={formSettings.adminPin}
                      onChange={(e) => setFormSettings({ ...formSettings, adminPin: e.target.value })}
                      placeholder="••••••••"
                      className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2.5 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 font-mono tracking-wider"
                    />
                    <p className="text-[10px] text-neutral-400 mt-1">Dapat diubah kapan saja. Disimpan secara rahasia di database Firestore.</p>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="py-3 px-6 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-xs transition active:scale-95 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Simpan Semua Pengaturan</span>
                  </button>
                </div>
              </form>

              {/* Pengaturan Kategori Produk (Katalog) Card */}
              <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-amber-100 text-amber-900">
                      <Tag className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-neutral-900 font-serif">Pengaturan Kategori Produk (Katalog)</h4>
                      <p className="text-xs text-neutral-500">Kelola daftar kategori yang tampil pada filter katalog website dan form produk baru.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetCategories}
                    className="text-neutral-600 hover:text-amber-900 text-xs font-medium flex items-center gap-1 bg-neutral-100 hover:bg-amber-50 px-2.5 py-1.5 rounded-lg border border-neutral-200 transition cursor-pointer"
                    title="Kembalikan ke Kategori Default"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Reset Default</span>
                  </button>
                </div>

                {/* Form Tambah Kategori Baru */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddCategory(); } }}
                    placeholder="Ketik nama kategori baru (contoh: Kerajinan Bambu, Pakaian Adat)..."
                    className="flex-1 bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3.5 py-2.5 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                  <button
                    type="button"
                    onClick={handleAddCategory}
                    className="py-2.5 px-4 bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition active:scale-95 cursor-pointer whitespace-nowrap"
                  >
                    <FolderPlus className="w-4 h-4" />
                    <span>+ Tambah</span>
                  </button>
                </div>

                {/* Daftar Kategori Aktif */}
                <div className="space-y-2 pt-2">
                  <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider">
                    Daftar Kategori Saat Ini ({activeFormCategories.length}):
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1">
                    {activeFormCategories.map((cat) => (
                      <div
                        key={cat.id}
                        className="flex items-center justify-between gap-2 p-2.5 bg-neutral-50 rounded-xl border border-neutral-200/80 hover:border-neutral-300 transition"
                      >
                        {editingCatId === cat.id ? (
                          <div className="flex items-center gap-1.5 flex-1">
                            <input
                              type="text"
                              value={editingCatName}
                              onChange={(e) => setEditingCatName(e.target.value)}
                              className="w-full bg-white text-xs px-2 py-1 border border-amber-400 rounded-lg focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateCategory(cat.id)}
                              className="p-1 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 cursor-pointer"
                              title="Simpan Nama Kategori"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => { setEditingCatId(null); setEditingCatName(''); }}
                              className="p-1 bg-neutral-300 text-neutral-700 rounded-md hover:bg-neutral-400 cursor-pointer"
                              title="Batal"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2 overflow-hidden">
                              <span className="w-2 h-2 rounded-full bg-amber-600 flex-shrink-0" />
                              <span className="text-xs font-semibold text-neutral-900 truncate">{cat.name}</span>
                              {cat.id === 'semua' && (
                                <span className="text-[10px] bg-neutral-200 text-neutral-600 px-1.5 py-0.5 rounded font-mono">Filter Global</span>
                              )}
                            </div>
                            {cat.id !== 'semua' && (
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <button
                                  type="button"
                                  onClick={() => { setEditingCatId(cat.id); setEditingCatName(cat.name); }}
                                  className="p-1 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200 rounded-lg transition cursor-pointer"
                                  title="Ubah Nama Kategori"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCategory(cat.id)}
                                  className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition cursor-pointer"
                                  title="Hapus Kategori"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Maintenance & Cache Clearing Card */}
              <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-200">
                  <div className="p-2 rounded-xl bg-amber-100 text-amber-900">
                    <RefreshCw className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-neutral-900 font-serif">Pembersihan Cache & Performa Sistem</h4>
                    <p className="text-xs text-neutral-500">
                      Hapus berkas temporary, cache browser, dan memori sesi tanpa mengganggu data utama.
                    </p>
                  </div>
                </div>

                <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3.5 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-950 space-y-1">
                    <p className="font-bold">Jaminan Keamanan Data Utama:</p>
                    <p className="text-emerald-800 text-[11px] leading-relaxed">
                      Proses ini <strong>100% aman</strong>. Seluruh data penting seperti katalog produk kerajinan, daftar pesanan pembeli, dan preferensi toko di Firestore / Database tetap tersimpan utuh.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="bg-stone-50 p-3 rounded-xl border border-stone-200/80">
                    <div className="flex items-center gap-1.5 font-bold text-neutral-800 mb-0.5">
                      <Database className="w-3.5 h-3.5 text-amber-700" />
                      <span>Data Utama</span>
                    </div>
                    <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-100 px-2 py-0.5 rounded-md inline-block mt-1">
                      ✓ Dijamin Aman
                    </span>
                  </div>

                  <div className="bg-stone-50 p-3 rounded-xl border border-stone-200/80">
                    <div className="flex items-center gap-1.5 font-bold text-neutral-800 mb-0.5">
                      <RefreshCw className="w-3.5 h-3.5 text-neutral-600" />
                      <span>Cache Browser</span>
                    </div>
                    <span className="text-[10px] text-neutral-500 mt-1 block">
                      Akan Dibersihkan
                    </span>
                  </div>

                  <div className="bg-stone-50 p-3 rounded-xl border border-stone-200/80">
                    <div className="flex items-center gap-1.5 font-bold text-neutral-800 mb-0.5">
                      <FileText className="w-3.5 h-3.5 text-neutral-600" />
                      <span>Draft Sementara</span>
                    </div>
                    <span className="text-[10px] text-neutral-500 mt-1 block">
                      Akan Dibersihkan
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    disabled={isClearingCache}
                    onClick={handleClearCache}
                    className="py-2.5 px-5 bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-xs transition active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isClearingCache ? 'animate-spin' : ''}`} />
                    <span>{isClearingCache ? 'Memproses Pembersihan Cache...' : 'Bersihkan Cache Sekarang'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Modal Add / Edit Product */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-sm">
          <div className="bg-white border border-neutral-200 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden text-neutral-900">
            <div className="px-6 py-4 bg-neutral-50 border-b border-neutral-200 flex items-center justify-between">
              <h3 className="font-bold text-sm sm:text-base text-neutral-900">
                {editingProduct ? 'Ubah Produk Kerajinan' : 'Tambah Produk Kerajinan Baru'}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="text-neutral-400 hover:text-neutral-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-3 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Nama Produk *</label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Contoh: Patung Garuda Kayu Jati Jepara"
                  className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Kategori *</label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 cursor-pointer"
                  >
                    {productDropdownCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Stok Barang *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={prodStock}
                    onChange={(e) => {
                      const val = e.target.value;
                      setProdStock(val);
                      if (val !== '' && parseInt(val, 10) <= 0) {
                        setProdIsPreOrder(true);
                      }
                    }}
                    className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Harga (Rp) *</label>
                  <input
                    type="number"
                    required
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    placeholder="450000"
                    className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Harga Coret (Opsional)</label>
                  <input
                    type="number"
                    value={prodOriginalPrice}
                    onChange={(e) => setProdOriginalPrice(e.target.value)}
                    placeholder="550000"
                    className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Bahan / Material</label>
                  <input
                    type="text"
                    value={prodMaterial}
                    onChange={(e) => setProdMaterial(e.target.value)}
                    placeholder="Kayu Jati Tua / Perak 925"
                    className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Asal Daerah Pengrajin</label>
                  <input
                    type="text"
                    value={prodOrigin}
                    onChange={(e) => setProdOrigin(e.target.value)}
                    placeholder="Bali, Buleleng, Petandakan"
                    className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              {/* Pre-Order Toggle Box */}
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodIsPreOrder}
                    onChange={(e) => setProdIsPreOrder(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-700 focus:ring-amber-500 accent-amber-700 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-amber-950">
                    Aktifkan Sistem Pre-Order (PO) untuk Barang Ini
                  </span>
                </label>
                <p className="text-[11px] text-amber-800 leading-snug">
                  Jika diaktifkan, produk ini dapat dipesan meskipun stok kosong (0) dan akan ditandai sebagai Pre-Order di katalog & nota WhatsApp.
                </p>

                {prodIsPreOrder && (
                  <div className="pt-1">
                    <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                      Estimasi Pengerjaan / Lead Time PO *
                    </label>
                    <input
                      type="text"
                      required={prodIsPreOrder}
                      value={prodPreOrderLeadTime}
                      onChange={(e) => setProdPreOrderLeadTime(e.target.value)}
                      placeholder="Contoh: 7 - 14 Hari Kerja / 2 Minggu"
                      className="w-full bg-white text-neutral-900 text-xs rounded-xl px-3 py-2 border border-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-800"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Badge Produk (Opsional)</label>
                <input
                  type="text"
                  value={prodBadge}
                  onChange={(e) => setProdBadge(e.target.value)}
                  placeholder="Best Seller / Limited / Handmade"
                  className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Foto / Gambar Produk *</label>
                
                <div className="space-y-2">
                  {/* Preview if image URL exists */}
                  {prodImageUrl ? (
                    <div className="relative rounded-xl border border-neutral-200 bg-neutral-50 p-2 flex items-center gap-3">
                      <img
                        src={prodImageUrl}
                        alt="Preview Foto Produk"
                        className="w-16 h-16 object-cover rounded-lg bg-neutral-200 flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0 text-xs">
                        <p className="font-semibold text-neutral-900 truncate">
                          {prodImageUrl.startsWith('data:') ? '📷 Foto Ter-upload (Galeri/Kamera)' : '🌐 URL Foto Web'}
                        </p>
                        <p className="text-[10px] text-neutral-500 truncate max-w-[200px]">
                          {prodImageUrl}
                        </p>
                        <button
                          type="button"
                          onClick={() => setProdImageUrl('')}
                          className="mt-1 text-[11px] font-medium text-red-600 hover:text-red-700 underline cursor-pointer"
                        >
                          Hapus & Ganti Foto
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {/* Upload button from HP / Laptop */}
                  <label className="flex items-center justify-center gap-2 px-3 py-3 rounded-xl border-2 border-dashed border-neutral-300 hover:border-neutral-900 bg-neutral-50 hover:bg-neutral-100 text-neutral-800 text-xs font-semibold cursor-pointer transition">
                    <Upload className="w-4 h-4 text-neutral-700" />
                    <span>Upload Foto dari HP / Laptop</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>

                  {/* Manual URL Input */}
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-0.5">Atau masukkan URL Foto (HTTPS):</label>
                    <input
                      type="url"
                      value={prodImageUrl}
                      onChange={(e) => setProdImageUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    />
                  </div>

                  {/* Preset image selector */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    <span className="text-[10px] text-neutral-500 whitespace-nowrap">Atau pilih foto contoh:</span>
                    {presetImages.map((img, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setProdImageUrl(img.url)}
                        className="px-2 py-0.5 rounded-md bg-neutral-100 hover:bg-neutral-200 text-[10px] text-neutral-800 whitespace-nowrap border border-neutral-200 cursor-pointer"
                      >
                        {img.label}
                      </button>
                    ))}
                  </div>

                  {/* Mode Tampilan Foto & Live Simulation Preview */}
                  <div className="bg-stone-50/90 border border-stone-200 rounded-2xl p-3.5 space-y-3 mt-2">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <label className="text-xs font-bold text-neutral-900">
                        Penyesuaian Tampilan Foto (Mencegah Terpotong)
                      </label>
                      <span className="text-[10px] bg-amber-100 text-amber-900 font-semibold px-2 py-0.5 rounded-md">
                        Rekomendasi: Utuh / Penuh
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setProdImageFit('contain')}
                        className={`p-2.5 rounded-xl border text-left flex items-start gap-2 transition cursor-pointer ${
                          prodImageFit === 'contain'
                            ? 'bg-amber-500/10 border-amber-600 text-amber-950 font-bold shadow-xs'
                            : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                        }`}
                      >
                        <div className="mt-0.5 w-4 h-4 rounded-full border-2 border-current flex items-center justify-center flex-shrink-0">
                          {prodImageFit === 'contain' && <div className="w-2 h-2 rounded-full bg-amber-700" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold">Foto Utuh / Penuh (Contain)</p>
                          <p className="text-[10px] text-neutral-500 leading-tight mt-0.5">
                            Menampilkan seluruh gambar tanpa terpotong sedikitpun. Ideal untuk patung, anyaman, & kerajinan.
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setProdImageFit('cover')}
                        className={`p-2.5 rounded-xl border text-left flex items-start gap-2 transition cursor-pointer ${
                          prodImageFit === 'cover'
                            ? 'bg-amber-500/10 border-amber-600 text-amber-950 font-bold shadow-xs'
                            : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                        }`}
                      >
                        <div className="mt-0.5 w-4 h-4 rounded-full border-2 border-current flex items-center justify-center flex-shrink-0">
                          {prodImageFit === 'cover' && <div className="w-2 h-2 rounded-full bg-amber-700" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold">Isi Kotak Frame (Cover)</p>
                          <p className="text-[10px] text-neutral-500 leading-tight mt-0.5">
                            Gambar memenuhi frame sampai ke pinggir (dapat memotong bagian tepi foto).
                          </p>
                        </div>
                      </button>
                    </div>

                    {/* Simulation Box */}
                    {prodImageUrl ? (
                      <div className="pt-1 border-t border-stone-200/80">
                        <div className="text-[11px] font-semibold text-neutral-700 mb-1.5 flex items-center justify-between">
                          <span>Simulasi Tampilan di Modal Detail Pembeli:</span>
                          <span className="text-[10px] text-amber-800 font-bold">Pratinjau Langsung</span>
                        </div>
                        <div className="relative h-36 w-full rounded-xl bg-stone-200/80 border border-neutral-300 flex items-center justify-center overflow-hidden p-2">
                          <img
                            src={prodImageUrl}
                            alt="Pratinjau Foto Produk"
                            className={`max-h-full max-w-full transition-all duration-300 ${
                              prodImageFit === 'contain' ? 'object-contain p-2' : 'object-cover w-full h-full'
                            }`}
                          />
                          <div className="absolute top-2 left-2 bg-neutral-900/80 text-white text-[9px] font-mono px-2 py-0.5 rounded backdrop-blur-sm">
                            {prodImageFit === 'contain' ? '✓ FOTO UTUH / PENUH (TIDAK TERPOTONG)' : '✂️ FOTO TER-CROP / ISI FRAME'}
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Deskripsi Karya</label>
                <textarea
                  rows={3}
                  value={prodDescription}
                  onChange={(e) => setProdDescription(e.target.value)}
                  placeholder="Jelaskan keunikan, proses pembuatan, dan ukuran barang..."
                  className="w-full bg-neutral-50 text-neutral-900 text-xs rounded-xl px-3 py-2 border border-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-neutral-200 text-xs font-medium text-neutral-700 hover:bg-neutral-100 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                >
                  {editingProduct ? 'Simpan Perubahan' : 'Tambah Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable / Downloadable PDF Invoice Modal */}
      {selectedInvoiceOrder && (
        <InvoiceModal
          order={selectedInvoiceOrder}
          settings={settings}
          isOpen={Boolean(selectedInvoiceOrder)}
          onClose={() => setSelectedInvoiceOrder(null)}
        />
      )}

      {/* Modal Konfirmasi Hapus Custom */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white border border-neutral-200 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center space-y-4 text-neutral-900 animate-scale-up">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 mx-auto flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-neutral-900 font-serif">
                Konfirmasi Hapus Data
              </h4>
              <p className="text-xs text-neutral-600 mt-1">
                Apakah Anda yakin ingin menghapus {deleteConfirm.type === 'product' ? 'produk' : 'pesanan'} berikut:
              </p>
              <p className="text-xs font-bold text-neutral-900 bg-neutral-100 p-2.5 rounded-xl mt-2 border border-neutral-200 break-words">
                &quot;{deleteConfirm.title}&quot;
              </p>
              <p className="text-[11px] text-rose-600 mt-2 font-medium">
                Tindakan ini tidak dapat dibatalkan dan akan menghapus data permanen.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 px-4 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold rounded-xl transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
              >
                {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
