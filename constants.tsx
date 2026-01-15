
import { Product, Table, Customer } from './types';

export const INITIAL_PRODUCTS: Product[] = [
  { id: '1', name: 'Classic Burger', price: 12.99, category: 'Food', stock: 50, image: 'https://picsum.photos/seed/burger/200' },
  { id: '2', name: 'Cheese Pizza', price: 15.50, category: 'Food', stock: 30, image: 'https://picsum.photos/seed/pizza/200' },
  { id: '3', name: 'Iced Latte', price: 4.50, category: 'Drinks', stock: 100, image: 'https://picsum.photos/seed/latte/200' },
  { id: '4', name: 'Chocolate Muffin', price: 3.25, category: 'Bakery', stock: 25, image: 'https://picsum.photos/seed/muffin/200' },
  { id: '5', name: 'Garden Salad', price: 9.99, category: 'Food', stock: 40, image: 'https://picsum.photos/seed/salad/200' },
  { id: '6', name: 'Green Tea', price: 2.99, category: 'Drinks', stock: 80, image: 'https://picsum.photos/seed/tea/200' },
  { id: '7', name: 'Pasta Carbonara', price: 14.00, category: 'Food', stock: 20, image: 'https://picsum.photos/seed/pasta/200' },
  { id: '8', name: 'Apple Pie', price: 5.50, category: 'Bakery', stock: 15, image: 'https://picsum.photos/seed/pie/200' },
];

export const INITIAL_TABLES: Table[] = [
  { id: 't1', number: 1, status: 'available', capacity: 2 },
  { id: 't2', number: 2, status: 'occupied', capacity: 4 },
  { id: 't3', number: 3, status: 'available', capacity: 4 },
  { id: 't4', number: 4, status: 'reserved', capacity: 6 },
  { id: 't5', number: 5, status: 'available', capacity: 2 },
  { id: 't6', number: 6, status: 'occupied', capacity: 8 },
];

export const INITIAL_CUSTOMERS: Customer[] = [
  { id: 'c1', name: 'John Doe', email: 'john@example.com', phone: '+1 234 567 890', totalSpent: 450.50 },
  { id: 'c2', name: 'Jane Smith', email: 'jane@example.com', phone: '+1 987 654 321', totalSpent: 1200.00 },
  { id: 'c3', name: 'Mike Ross', email: 'mike@example.com', phone: '+1 555 019 283', totalSpent: 0 },
];
