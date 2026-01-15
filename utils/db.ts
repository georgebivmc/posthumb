
import { Order, Product, Customer, Promo } from '../types';

const STORAGE_KEYS = {
  ORDERS: 'saleos_orders',
  PRODUCTS: 'saleos_products',
  CUSTOMERS: 'saleos_customers',
  PROMOS: 'saleos_promos',
  PENDING_SYNC: 'saleos_pending_sync'
};

export const saveLocalData = (key: string, data: any) => {
  localStorage.setItem(key, JSON.stringify(data));
};

export const getLocalData = <T>(key: string, fallback: T): T => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : fallback;
};

export const Persistence = {
  saveOrders: (orders: Order[]) => saveLocalData(STORAGE_KEYS.ORDERS, orders),
  getOrders: () => getLocalData<Order[]>(STORAGE_KEYS.ORDERS, []),
  
  saveProducts: (products: Product[]) => saveLocalData(STORAGE_KEYS.PRODUCTS, products),
  getProducts: (fallback: Product[]) => getLocalData<Product[]>(STORAGE_KEYS.PRODUCTS, fallback),

  savePromos: (promos: Promo[]) => saveLocalData(STORAGE_KEYS.PROMOS, promos),
  getPromos: () => getLocalData<Promo[]>(STORAGE_KEYS.PROMOS, []),
  
  addPendingOrder: (order: Order) => {
    const pending = getLocalData<Order[]>(STORAGE_KEYS.PENDING_SYNC, []);
    saveLocalData(STORAGE_KEYS.PENDING_SYNC, [...pending, order]);
  },
  
  getPendingOrders: () => getLocalData<Order[]>(STORAGE_KEYS.PENDING_SYNC, []),
  clearPendingOrders: () => localStorage.removeItem(STORAGE_KEYS.PENDING_SYNC)
};
