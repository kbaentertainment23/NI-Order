import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot
} from 'firebase/firestore';
import { db } from './firebase';
import { Product, Order, StoreSettings } from './types';
import { INITIAL_PRODUCTS, INITIAL_SETTINGS } from './initialData';

const PRODUCTS_COLLECTION = 'products';
const ORDERS_COLLECTION = 'orders';
const SETTINGS_COLLECTION = 'settings';
const SETTINGS_DOC_ID = 'store_config';

/**
 * Recursively remove properties with `undefined` values from an object,
 * as Firebase Firestore rejects any field set to `undefined`.
 */
function sanitizeForFirestore<T extends Record<string, any>>(obj: T): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        cleaned[key] = sanitizeForFirestore(value);
      } else if (Array.isArray(value)) {
        cleaned[key] = value.map((item) =>
          typeof item === 'object' && item !== null ? sanitizeForFirestore(item) : item
        );
      } else {
        cleaned[key] = value;
      }
    }
  }
  return cleaned;
}

/**
 * Subscribe or fetch all products from Firestore.
 */
export async function fetchProductsFromFirestore(): Promise<Product[]> {
  try {
    const querySnapshot = await getDocs(collection(db, PRODUCTS_COLLECTION));
    if (querySnapshot.empty) {
      // Seed initial products if collection is empty
      await seedProductsToFirestore(INITIAL_PRODUCTS);
      return INITIAL_PRODUCTS;
    }

    const products: Product[] = [];
    querySnapshot.forEach((docSnap) => {
      products.push({ id: docSnap.id, ...docSnap.data() } as Product);
    });

    return products;
  } catch (err) {
    console.warn('Firestore products fetch error, returning initial products:', err);
    return INITIAL_PRODUCTS;
  }
}

/**
 * Seed initial products to Firestore
 */
export async function seedProductsToFirestore(productsToSeed: Product[]): Promise<void> {
  try {
    for (const prod of productsToSeed) {
      const { id, ...prodData } = prod;
      await setDoc(doc(db, PRODUCTS_COLLECTION, id), sanitizeForFirestore(prodData));
    }
  } catch (err) {
    console.error('Error seeding products:', err);
  }
}

/**
 * Add product to Firestore
 */
export async function addProductToFirestore(product: Omit<Product, 'id'>): Promise<Product> {
  const cleanData = sanitizeForFirestore(product);
  const docRef = await addDoc(collection(db, PRODUCTS_COLLECTION), cleanData);
  return { id: docRef.id, ...product };
}

/**
 * Update product in Firestore
 */
export async function updateProductInFirestore(product: Product): Promise<void> {
  const { id, ...data } = product;
  const cleanData = sanitizeForFirestore(data);
  await setDoc(doc(db, PRODUCTS_COLLECTION, id), cleanData, { merge: true });
}

/**
 * Delete product from Firestore
 */
export async function deleteProductFromFirestore(id: string): Promise<void> {
  await deleteDoc(doc(db, PRODUCTS_COLLECTION, id));
}

/**
 * Fetch store settings from Firestore
 */
export async function fetchSettingsFromFirestore(): Promise<StoreSettings> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return docSnap.data() as StoreSettings;
    } else {
      // Seed initial settings
      await setDoc(docRef, sanitizeForFirestore(INITIAL_SETTINGS));
      return INITIAL_SETTINGS;
    }
  } catch (err) {
    console.warn('Firestore settings fetch error, returning initial settings:', err);
    return INITIAL_SETTINGS;
  }
}

/**
 * Save store settings to Firestore
 */
export async function saveSettingsToFirestore(settings: StoreSettings): Promise<void> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
    const cleanSettings = sanitizeForFirestore(settings);
    await setDoc(docRef, cleanSettings, { merge: true });
    console.log('Settings successfully persisted to Firestore:', cleanSettings);
  } catch (err) {
    console.error('Error saving settings to Firestore:', err);
    throw err;
  }
}

/**
 * Subscribe to real-time products updates in Firestore.
 */
export function subscribeProductsFromFirestore(callback: (products: Product[]) => void) {
  const colRef = collection(db, PRODUCTS_COLLECTION);
  return onSnapshot(
    colRef,
    (querySnapshot) => {
      if (querySnapshot.empty) {
        callback([]);
        return;
      }
      const products: Product[] = [];
      querySnapshot.forEach((docSnap) => {
        products.push({ id: docSnap.id, ...docSnap.data() } as Product);
      });
      callback(products);
    },
    (err) => {
      console.warn('Real-time products listener error:', err);
    }
  );
}

/**
 * Subscribe to real-time store settings updates in Firestore
 */
export function subscribeSettingsFromFirestore(callback: (settings: StoreSettings) => void) {
  const docRef = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
  return onSnapshot(
    docRef,
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as StoreSettings;
        callback(data);
      }
    },
    (err) => {
      console.warn('Real-time settings listener error:', err);
    }
  );
}

/**
 * Save order to Firestore and automatically reduce product stock for active orders
 */
export async function saveOrderToFirestore(order: Order): Promise<void> {
  const docRef = doc(db, ORDERS_COLLECTION, order.id);
  const existingSnap = await getDoc(docRef);
  
  // If order already exists in Firestore, avoid duplicate stock deduction
  if (existingSnap.exists()) {
    await setDoc(docRef, sanitizeForFirestore(order), { merge: true });
    return;
  }

  await setDoc(docRef, sanitizeForFirestore(order));

  // Deduct stock if order is active (e.g. 'Menunggu Pembayaran')
  if (order.status !== 'Dibatalkan' && order.items && order.items.length > 0) {
    for (const item of order.items) {
      try {
        const prodRef = doc(db, PRODUCTS_COLLECTION, item.productId);
        const prodSnap = await getDoc(prodRef);
        if (prodSnap.exists()) {
          const currentStock = prodSnap.data().stock ?? 0;
          const updatedStock = Math.max(0, currentStock - item.quantity);
          await updateDoc(prodRef, { stock: updatedStock });
        }
      } catch (err) {
        console.error(`Error reducing stock for product ${item.productId}:`, err);
      }
    }
  }
}

/**
 * Fetch all orders from Firestore
 */
export async function fetchOrdersFromFirestore(): Promise<Order[]> {
  try {
    const querySnapshot = await getDocs(
      query(collection(db, ORDERS_COLLECTION), orderBy('createdAt', 'desc'))
    );
    const orders: Order[] = [];
    querySnapshot.forEach((docSnap) => {
      orders.push(docSnap.data() as Order);
    });
    return orders;
  } catch (err) {
    console.warn('Firestore orders fetch error:', err);
    return [];
  }
}

/**
 * Subscribe to real-time orders updates in Firestore
 */
export function subscribeOrdersFromFirestore(callback: (orders: Order[]) => void) {
  const q = query(collection(db, ORDERS_COLLECTION), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (querySnapshot) => {
      const orders: Order[] = [];
      querySnapshot.forEach((docSnap) => {
        orders.push(docSnap.data() as Order);
      });
      callback(orders);
    },
    (err) => {
      console.warn('Real-time orders listener error:', err);
    }
  );
}

/**
 * Update order status in Firestore and manage product stock automatically:
 * - Reads fresh order document directly from Firestore to ensure idempotent operations.
 * - When changing status to 'Dibatalkan': Restore/return exact stock quantities to products in catalog.
 * - When changing status from 'Dibatalkan' to active status: Re-deduct stock quantities from catalog.
 */
export async function updateOrderStatusInFirestore(
  orderId: string,
  newStatus: Order['status']
): Promise<void> {
  const docRef = doc(db, ORDERS_COLLECTION, orderId);

  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) return;

    const currentOrderInDb = snap.data() as Order;
    const oldStatus = currentOrderInDb.status;

    // Prevent duplicate stock changes if status is already the same in Firestore
    if (oldStatus === newStatus) {
      return;
    }

    // Update order status in Firestore first
    await updateDoc(docRef, { status: newStatus });

    // Case 1: Canceling active order (Active -> Dibatalkan) => Restore stock for each item
    if (oldStatus !== 'Dibatalkan' && newStatus === 'Dibatalkan') {
      if (currentOrderInDb.items && currentOrderInDb.items.length > 0) {
        for (const item of currentOrderInDb.items) {
          try {
            const prodRef = doc(db, PRODUCTS_COLLECTION, item.productId);
            const prodSnap = await getDoc(prodRef);
            if (prodSnap.exists()) {
              const currentStock = prodSnap.data().stock ?? 0;
              await updateDoc(prodRef, { stock: currentStock + item.quantity });
            }
          } catch (err) {
            console.error(`Error restoring stock for product ${item.productId}:`, err);
          }
        }
      }
    }
    // Case 2: Reactivating canceled order (Dibatalkan -> Active) => Re-deduct stock for each item
    else if (oldStatus === 'Dibatalkan' && newStatus !== 'Dibatalkan') {
      if (currentOrderInDb.items && currentOrderInDb.items.length > 0) {
        for (const item of currentOrderInDb.items) {
          try {
            const prodRef = doc(db, PRODUCTS_COLLECTION, item.productId);
            const prodSnap = await getDoc(prodRef);
            if (prodSnap.exists()) {
              const currentStock = prodSnap.data().stock ?? 0;
              const updatedStock = Math.max(0, currentStock - item.quantity);
              await updateDoc(prodRef, { stock: updatedStock });
            }
          } catch (err) {
            console.error(`Error re-deducting stock for product ${item.productId}:`, err);
          }
        }
      }
    }
  } catch (err) {
    console.error('Error in updateOrderStatusInFirestore:', err);
  }
}

/**
 * Delete order from Firestore.
 * If order was active (not 'Dibatalkan'), restore product stock before deleting.
 */
export async function deleteOrderFromFirestore(orderId: string): Promise<void> {
  const docRef = doc(db, ORDERS_COLLECTION, orderId);

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const currentOrderInDb = snap.data() as Order;

      // If the order was active (not canceled), return stock to products before deleting
      if (currentOrderInDb.status !== 'Dibatalkan' && currentOrderInDb.items) {
        for (const item of currentOrderInDb.items) {
          try {
            const prodRef = doc(db, PRODUCTS_COLLECTION, item.productId);
            const prodSnap = await getDoc(prodRef);
            if (prodSnap.exists()) {
              const currentStock = prodSnap.data().stock ?? 0;
              await updateDoc(prodRef, { stock: currentStock + item.quantity });
            }
          } catch (err) {
            console.error(`Error restoring stock on deletion for product ${item.productId}:`, err);
          }
        }
      }

      await deleteDoc(docRef);
    }
  } catch (err) {
    console.error('Error in deleteOrderFromFirestore:', err);
  }
}
