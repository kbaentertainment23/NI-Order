'use client';

import React, { useState, useEffect } from 'react';
import { Product, CartItem, Order, StoreSettings } from '@/lib/types';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS, INITIAL_SETTINGS } from '@/lib/initialData';
import {
  fetchProductsFromFirestore,
  subscribeProductsFromFirestore,
  addProductToFirestore,
  updateProductInFirestore,
  deleteProductFromFirestore,
  fetchSettingsFromFirestore,
  saveSettingsToFirestore,
  subscribeSettingsFromFirestore,
  saveOrderToFirestore,
  fetchOrdersFromFirestore,
  subscribeOrdersFromFirestore,
  updateOrderStatusInFirestore,
  deleteOrderFromFirestore,
  seedProductsToFirestore,
} from '@/lib/firestoreService';
import { Navbar } from '@/components/Navbar';
import { StoreHero } from '@/components/StoreHero';
import { CategoryBar } from '@/components/CategoryBar';
import { ProductCard } from '@/components/ProductCard';
import { ProductDetailModal } from '@/components/ProductDetailModal';
import { CartDrawer } from '@/components/CartDrawer';
import { AdminLoginModal } from '@/components/AdminLoginModal';
import { AdminDashboard } from '@/components/AdminDashboard';
import { formatRupiah, generateInvoiceNumber, buildWhatsAppInvoiceUrl, buildWhatsAppLink, formatWhatsAppPhone } from '@/lib/format';
import { Check, ShoppingBag, Store, Heart, Phone, ShieldCheck, Sparkles, MessageCircle } from 'lucide-react';

export default function HomePage() {
  // Products & Data State
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [settings, setSettings] = useState<StoreSettings>(INITIAL_SETTINGS);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter & Search State
  const [selectedCategory, setSelectedCategory] = useState<string>('semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('terbaru');
  const [stockFilter, setStockFilter] = useState<string>('semua');

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);

  // Selected Product Detail Modal
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Admin Auth & Dashboard State
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(false);
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false);

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<string>('');

  // 1. Initial Load & Firebase Sync
  useEffect(() => {
    const initLocalData = () => {
      setHasMounted(true);

      try {
        const savedCart = localStorage.getItem('craft_cart');
        if (savedCart) setCart(JSON.parse(savedCart));
      } catch (e) {
        console.warn('Could not read cart from localStorage', e);
      }

      if (localStorage.getItem('is_craft_admin_logged_in') === 'true') {
        setIsAdminLoggedIn(true);
      }
    };

    initLocalData();

    async function loadData() {
      setIsLoading(true);
      try {
        const [fetchedProducts, fetchedSettings, fetchedOrders] = await Promise.all([
          fetchProductsFromFirestore(),
          fetchSettingsFromFirestore(),
          fetchOrdersFromFirestore(),
        ]);

        if (fetchedProducts && fetchedProducts.length > 0) {
          setProducts(fetchedProducts);
        }
        if (fetchedSettings) {
          setSettings({
            ...fetchedSettings,
            adminPin: fetchedSettings.adminPin === '123456' ? 'budiardika25' : (fetchedSettings.adminPin || 'budiardika25')
          });
        }
        if (fetchedOrders) {
          setOrders(fetchedOrders);
        }
      } catch (err) {
        console.error('Error fetching initial data:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadData();

    const unsubscribeProducts = subscribeProductsFromFirestore((newProducts) => {
      if (newProducts && newProducts.length > 0) {
        setProducts(newProducts);
      }
    });

    const unsubscribeSettings = subscribeSettingsFromFirestore((newSettings) => {
      if (newSettings) {
        setSettings((prev) => ({
          ...prev,
          ...newSettings,
        }));
      }
    });

    const unsubscribeOrders = subscribeOrdersFromFirestore((newOrders) => {
      if (newOrders) {
        const uniqueMap = new Map<string, Order>();
        newOrders.forEach((o) => {
          if (o && o.id) uniqueMap.set(o.id, o);
        });
        setOrders(Array.from(uniqueMap.values()));
      }
    });

    return () => {
      unsubscribeProducts();
      unsubscribeSettings();
      unsubscribeOrders();
    };
  }, []);

  // Save Cart to LocalStorage on change
  useEffect(() => {
    if (hasMounted) {
      localStorage.setItem('craft_cart', JSON.stringify(cart));
    }
  }, [cart, hasMounted]);

  // Toast Helper
  const triggerToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage('');
    }, 3000);
  };

  // Cart Handlers
  const handleAddToCart = (product: Product, quantity = 1, notes = '', e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    // Block only if stock is 0 AND it's not a pre-order product
    if (product.stock <= 0 && !product.isPreOrder) {
      triggerToast('Stok produk ini sedang habis.');
      return;
    }

    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.product.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        const newQty = updated[existingIndex].quantity + quantity;
        const maxAllowed = product.isPreOrder ? 99 : Math.max(1, product.stock);
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: Math.min(newQty, maxAllowed),
          notes: notes || updated[existingIndex].notes,
        };
        return updated;
      } else {
        return [...prev, { product, quantity, notes }];
      }
    });

    const isPO = product.isPreOrder || product.stock <= 0;
    triggerToast(
      isPO
        ? `⏳ "${product.name}" ditambahkan sebagai Pre-Order!`
        : `✔ "${product.name}" ditambahkan ke keranjang!`
    );
  };

  const handleUpdateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveCartItem(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    triggerToast('Produk dihapus dari keranjang.');
  };

  const handleClearCart = () => {
    setCart([]);
  };

  // Direct WhatsApp Buy (Single Product)
  const handleDirectBuyWhatsApp = async (
    product: Product,
    quantity: number,
    notes: string
  ) => {
    const now = new Date().getTime();
    const singleOrder: Order = {
      id: `ord-${now}-${quantity}`,
      invoiceNumber: generateInvoiceNumber(),
      customerName: 'Pembeli Direct WA',
      customerPhone: settings.adminPhone,
      customerAddress: 'Alamat dikonfirmasi via Chat WA',
      notes: notes,
      items: [
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: quantity,
          total: product.price * quantity,
        },
      ],
      totalAmount: product.price * quantity,
      status: 'Menunggu Pembayaran',
      createdAt: now,
    };

    try {
      await saveOrderToFirestore(singleOrder);
      setOrders((prev) => {
        const map = new Map<string, Order>();
        [singleOrder, ...prev].forEach((o) => {
          if (o && o.id) map.set(o.id, o);
        });
        return Array.from(map.values());
      });
    } catch (err) {
      console.error(err);
    }

    const waUrl = buildWhatsAppInvoiceUrl(singleOrder, settings);
    window.open(waUrl, '_blank');
  };

  // Admin Auth Handlers
  const handleAdminLoginSuccess = () => {
    setIsAdminLoggedIn(true);
    localStorage.setItem('is_craft_admin_logged_in', 'true');
    setIsAdminLoginOpen(false);
    setIsAdminDashboardOpen(true);
    triggerToast('🎉 Berhasil Login Admin!');
  };

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false);
    localStorage.removeItem('is_craft_admin_logged_in');
    setIsAdminDashboardOpen(false);
    triggerToast('Sudah keluar dari mode Admin.');
  };

  // Firestore Admin Operations
  const handleAddProduct = async (p: Omit<Product, 'id'>) => {
    const newProd = await addProductToFirestore(p);
    setProducts((prev) => [newProd, ...prev]);
  };

  const handleUpdateProduct = async (p: Product) => {
    await updateProductInFirestore(p);
    setProducts((prev) => prev.map((item) => (item.id === p.id ? p : item)));
  };

  const handleDeleteProduct = async (id: string) => {
    await deleteProductFromFirestore(id);
    setProducts((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateOrderStatus = async (orderId: string, status: Order['status']) => {
    const existingOrder = orders.find((o) => o.id === orderId);
    await updateOrderStatusInFirestore(orderId, status);

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );

    if (existingOrder && existingOrder.status !== status) {
      if (status === 'Dibatalkan') {
        const totalRestoredItems = existingOrder.items.reduce((sum, item) => sum + item.quantity, 0);
        triggerToast(
          `🚫 Pesanan #${existingOrder.invoiceNumber} dibatalkan. Stok ${totalRestoredItems} item dikembalikan otomatis!`
        );
      } else if (existingOrder.status === 'Dibatalkan') {
        triggerToast(`✔ Status pesanan #${existingOrder.invoiceNumber} diaktifkan kembali & stok telah dikurangi!`);
      } else {
        triggerToast(`Status pesanan #${existingOrder.invoiceNumber} diperbarui menjadi "${status}".`);
      }
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    const existingOrder = orders.find((o) => o.id === orderId);
    await deleteOrderFromFirestore(orderId);

    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    if (existingOrder && existingOrder.status !== 'Dibatalkan') {
      triggerToast(`Pesanan #${existingOrder.invoiceNumber} dihapus & stok produk dikembalikan ke katalog.`);
    } else {
      triggerToast('Pesanan berhasil dihapus.');
    }
  };

  const handleSaveSettings = async (s: StoreSettings) => {
    await saveSettingsToFirestore(s);
    setSettings(s);
    triggerToast('Pengaturan toko berhasil tersimpan permanen di database Firebase!');
  };

  const handleSeedInitialData = async () => {
    await seedProductsToFirestore(INITIAL_PRODUCTS);
    setProducts(INITIAL_PRODUCTS);
    triggerToast('Database berhasil di-reset ke data produk awal!');
  };

  // Active Store Categories
  const activeCategories = settings.categories && settings.categories.length > 0
    ? settings.categories
    : INITIAL_CATEGORIES;

  // Validate selected category against active categories
  const isValidCategorySelected =
    selectedCategory === 'semua' ||
    activeCategories.some(
      (c) => c.id === selectedCategory || c.name.toLowerCase() === selectedCategory.toLowerCase()
    );
  const effectiveCategory = isValidCategorySelected ? selectedCategory : 'semua';

  // Filtering & Sorting Products
  const filteredProducts = products.filter((p) => {
    const matchesCategory =
      effectiveCategory === 'semua' ||
      p.category.toLowerCase() === effectiveCategory.toLowerCase() ||
      activeCategories.some(
        (c) =>
          c.id === effectiveCategory &&
          (p.category.toLowerCase() === c.id.toLowerCase() ||
            p.category.toLowerCase() === c.name.toLowerCase())
      );

    const matchesSearch =
      searchQuery.trim() === '' ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.origin.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.material.toLowerCase().includes(searchQuery.toLowerCase());

    let matchesStock = true;
    if (stockFilter === 'ready') {
      matchesStock = p.stock > 0 && !p.isPreOrder;
    } else if (stockFilter === 'preorder') {
      matchesStock = Boolean(p.isPreOrder) || p.stock <= 0;
    }

    return matchesCategory && matchesSearch && matchesStock;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'termurah') return a.price - b.price;
    if (sortBy === 'termahal') return b.price - a.price;
    if (sortBy === 'terpopuler') return b.reviewCount - a.reviewCount;
    return (b.createdAt || 0) - (a.createdAt || 0); // terbaru
  });

  const cartTotalCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans selection:bg-neutral-900 selection:text-white pb-20">
      
      {/* Toast Floating Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-neutral-900 text-white text-xs font-semibold px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 border border-neutral-800 animate-bounce">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header / Navbar */}
      <Navbar
        settings={settings}
        cartCount={cartTotalCount}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onOpenCart={() => setIsCartOpen(true)}
        isAdminLoggedIn={isAdminLoggedIn}
        onOpenAdminLogin={() => setIsAdminLoginOpen(true)}
        onOpenAdminDashboard={() => setIsAdminDashboardOpen(true)}
        onLogoutAdmin={handleAdminLogout}
      />

      {/* Hero Showcase Section */}
      <StoreHero
        settings={settings}
        onExploreClick={() => {
          const el = document.getElementById('katalog-section');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* Category Bar & Sort Options */}
      <div id="katalog-section">
        <CategoryBar
          categories={activeCategories}
          selectedCategory={effectiveCategory}
          onSelectCategory={setSelectedCategory}
          sortBy={sortBy}
          onSelectSort={setSortBy}
          totalProducts={sortedProducts.length}
          stockFilter={stockFilter}
          onSelectStockFilter={setStockFilter}
        />
      </div>

      {/* Main Catalog Product Grid */}
      <main className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-3 sm:py-8">
        
        {isLoading ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full border-4 border-neutral-900 border-t-transparent animate-spin" />
            <p className="text-neutral-500 text-xs font-medium">Memuat Katalog Kerajinan Nusantara...</p>
          </div>
        ) : sortedProducts.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-3xl border border-neutral-200/80 shadow-xs space-y-3 my-6">
            <Store className="w-12 h-12 mx-auto text-neutral-400 mb-2" />
            <h3 className="text-base font-bold text-neutral-800">Tidak ada produk ditemukan</h3>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto">
              Coba gunakan kata kunci pencarian lain atau ubah kategori pilihan Anda.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('semua');
                setSearchQuery('');
              }}
              className="mt-2 py-2 px-4 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold transition shadow-xs"
            >
              Reset Filter Pencarian
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-4 lg:gap-5">
            {sortedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={setSelectedProduct}
                onAddToCart={(p, e) => handleAddToCart(p, 1, '', e)}
              />
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-8 sm:mt-12 bg-neutral-900 text-neutral-300 py-5 pb-16 md:py-8 px-4 sm:px-6 lg:px-8 text-xs border-t border-neutral-800">
        <div className="max-w-7xl mx-auto">
          
          {/* Mobile Optimized Compact Footer */}
          <div className="flex md:hidden flex-col gap-2.5 text-center items-center">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-white font-serif font-bold text-sm">
                <Store className="w-4 h-4 text-amber-400" />
                <span>{settings.storeName}</span>
              </div>
              <p className="text-neutral-400 text-[11px] max-w-xs mx-auto leading-relaxed">
                {settings.tagline}
              </p>
              <p className="text-neutral-500 text-[10px]">
                📍 {settings.address}
              </p>
            </div>

            {/* Quick Feature Badges Row */}
            <div className="flex flex-wrap items-center justify-center gap-1 text-[10px] text-neutral-400">
              <span className="bg-neutral-800/90 text-neutral-300 px-2 py-0.5 rounded-full border border-neutral-700/80">
                ✓ WA Invoice
              </span>
              <span className="bg-neutral-800/90 text-neutral-300 px-2 py-0.5 rounded-full border border-neutral-700/80">
                ✓ Ready & Pre-Order
              </span>
              <span className="bg-neutral-800/90 text-neutral-300 px-2 py-0.5 rounded-full border border-neutral-700/80">
                ✓ Pengrajin Asli
              </span>
            </div>

            <p className="text-[10px] text-neutral-500 pt-1 border-t border-neutral-800/80 w-full">
              © {new Date().getFullYear()} {settings.storeName}. All rights reserved.
            </p>
          </div>

          {/* Desktop Full 3-Column Footer */}
          <div className="hidden md:grid grid-cols-3 gap-8">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-white font-serif font-bold text-lg">
                <Store className="w-5 h-5 text-amber-400" />
                <span>{settings.storeName}</span>
              </div>
              <p className="text-neutral-400 text-xs leading-relaxed">
                {settings.tagline}
              </p>
              <p className="text-neutral-500 text-[11px] pt-1">
                📍 {settings.address}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-neutral-200 text-sm">Kemudahan Transaksi:</h4>
              <ul className="space-y-1.5 text-neutral-400 text-[11px]">
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Katalog Online Langsung
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Masukkan Keranjang Tanpa Ribet
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Invoice Otomatis Terhubung Chat WA
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Database Realtime Firebase
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-neutral-200 text-sm">Hubungi Pengrajin / Admin:</h4>
              <a
                href={buildWhatsAppLink(settings.adminPhone, 'halo admin, ada yang ingin saya tanyakan')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition shadow"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat WhatsApp: +{formatWhatsAppPhone(settings.adminPhone)}</span>
              </a>
              <p className="text-[10px] text-neutral-500 pt-2">
                © {new Date().getFullYear()} {settings.storeName}. All rights reserved.
              </p>
            </div>
          </div>

        </div>
      </footer>

      {/* Modals & Drawers */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(p, q, n) => handleAddToCart(p, q, n)}
        onDirectBuyWhatsApp={(p, q, n) => handleDirectBuyWhatsApp(p, q, n)}
        settings={settings}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        settings={settings}
        onSaveOrderToFirestore={async (ord) => {
          await saveOrderToFirestore(ord);
          setOrders((prev) => [ord, ...prev]);
        }}
      />

      <AdminLoginModal
        isOpen={isAdminLoginOpen}
        onClose={() => setIsAdminLoginOpen(false)}
        onLoginSuccess={handleAdminLoginSuccess}
        correctPin={settings.adminPin || '123456'}
      />

      <AdminDashboard
        isOpen={isAdminDashboardOpen}
        onClose={() => setIsAdminDashboardOpen(false)}
        products={products}
        orders={orders}
        settings={settings}
        categories={activeCategories}
        onAddProduct={handleAddProduct}
        onUpdateProduct={handleUpdateProduct}
        onDeleteProduct={handleDeleteProduct}
        onUpdateOrderStatus={handleUpdateOrderStatus}
        onDeleteOrder={handleDeleteOrder}
        onSaveSettings={handleSaveSettings}
        onSeedInitialData={handleSeedInitialData}
      />

      {/* Sticky Bottom Bar for Mobile HP Ordering Comfort */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-neutral-200/90 px-3 py-2 shadow-2xl flex items-center justify-between gap-2">
        <button
          onClick={() => {
            const el = document.getElementById('katalog-section');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
          className="flex flex-col items-center justify-center p-1.5 text-neutral-600 hover:text-neutral-900 transition text-[10px] font-medium min-w-[50px] cursor-pointer"
        >
          <Store className="w-4 h-4 text-neutral-700" />
          <span>Katalog</span>
        </button>

        <a
          href={buildWhatsAppLink(settings.adminPhone, 'halo admin, ada yang ingin saya tanyakan')}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center p-1.5 text-emerald-700 hover:text-emerald-800 transition text-[10px] font-medium min-w-[50px]"
        >
          <MessageCircle className="w-4 h-4 text-emerald-600" />
          <span>Chat WA</span>
        </a>

        <button
          onClick={() => setIsCartOpen(true)}
          className="flex-1 py-2.5 px-3 bg-neutral-900 hover:bg-neutral-800 text-white rounded-xl flex items-center justify-between shadow-xs transition active:scale-95 cursor-pointer text-xs"
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            <span>Keranjang ({cartTotalCount})</span>
          </div>
          <div className="flex items-center gap-1 font-bold">
            <span className="text-[11px] text-amber-300">
              {cartTotalCount > 0
                ? formatRupiah(cart.reduce((s, i) => s + i.product.price * i.quantity, 0))
                : 'Kosong'}
            </span>
            <span className="text-[10px] bg-neutral-800 px-1.5 py-0.5 rounded-md text-amber-200 font-mono">Pesan &gt;</span>
          </div>
        </button>
      </div>

    </div>
  );
}
