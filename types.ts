
export enum View {
  DASHBOARD = 'DASHBOARD',
  POS = 'POS',
  INVENTORY = 'INVENTORY',
  CUSTOMERS = 'CUSTOMERS',
  REPORTS = 'REPORTS',
  TABLES = 'TABLES',
  MEDIA = 'MEDIA',
  SETTINGS = 'SETTINGS'
}

export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  stock: number;
  image: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  date: string;
  customerName?: string;
  paymentMethod: 'cash' | 'card' | 'upi';
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalSpent: number;
}

export interface Table {
  id: string;
  number: number;
  status: 'available' | 'occupied' | 'reserved';
  capacity: number;
}

export interface Promo {
  id: string;
  title: string;
  type: 'image' | 'video';
  url: string;
  createdAt: string;
}
