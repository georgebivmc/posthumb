
import React, { useState, useEffect } from 'react';
import { View, Product, CartItem, Order, Customer, Table, Promo } from './types';
import { INITIAL_PRODUCTS, INITIAL_TABLES, INITIAL_CUSTOMERS } from './constants';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './views/Dashboard';
import POSView from './views/POSView';
import InventoryView from './views/InventoryView';
import CustomersView from './views/CustomersView';
import TablesView from './views/TablesView';
import ReportsView from './views/ReportsView';
import MediaCenterView from './views/MediaCenterView';
import LiveAssistant from './components/LiveAssistant';
import { Persistence } from './utils/db';

const App: React.FC = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  const [products, setProducts] = useState<Product[]>(() => Persistence.getProducts(INITIAL_PRODUCTS));
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>(() => Persistence.getOrders());
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [tables, setTables] = useState<Table[]>(INITIAL_TABLES);
  const [promos, setPromos] = useState<Promo[]>(() => Persistence.getPromos());
  const [reportsFilter, setReportsFilter] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [showCheckoutSuccess, setShowCheckoutSuccess] = useState(false);

  // Sync Logic
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      attemptSync();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const attemptSync = async () => {
    const pending = Persistence.getPendingOrders();
    if (pending.length === 0) return;

    setIsSyncing(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    Persistence.clearPendingOrders();
    setIsSyncing(false);
  };

  useEffect(() => Persistence.saveProducts(products), [products]);
  useEffect(() => Persistence.saveOrders(orders), [orders]);
  useEffect(() => Persistence.savePromos(promos), [promos]);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const updateCartQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(0, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const completeOrder = (paymentMethod: 'cash' | 'card' | 'upi', customerName?: string) => {
    if (cart.length === 0) return;

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const newOrder: Order = {
      id: `ORD-${Date.now()}`,
      items: [...cart],
      total,
      date: new Date().toISOString(),
      customerName,
      paymentMethod
    };

    setOrders(prev => [newOrder, ...prev]);
    
    if (!isOnline) {
      Persistence.addPendingOrder(newOrder);
    }

    setProducts(prev => prev.map(p => {
      const cartItem = cart.find(ci => ci.id === p.id);
      return cartItem ? { ...p, stock: p.stock - cartItem.quantity } : p;
    }));

    setCart([]);
    setShowCheckoutSuccess(true);
    setTimeout(() => setShowCheckoutSuccess(false), 3000);
  };

  const renderView = () => {
    switch (currentView) {
      case View.DASHBOARD:
        return <Dashboard orders={orders} products={products} customers={customers} />;
      case View.POS:
        return (
          <POSView 
            products={products} 
            cart={cart} 
            addToCart={addToCart} 
            removeFromCart={removeFromCart} 
            updateCartQuantity={updateCartQuantity}
            onCheckout={completeOrder}
          />
        );
      case View.INVENTORY:
        return <InventoryView products={products} setProducts={setProducts} />;
      case View.CUSTOMERS:
        return <CustomersView customers={customers} />;
      case View.TABLES:
        return <TablesView tables={tables} setTables={setTables} />;
      case View.REPORTS:
        return <ReportsView orders={orders} searchQuery={reportsFilter} />;
      case View.MEDIA:
        return <MediaCenterView promos={promos} setPromos={setPromos} />;
      default:
        return <Dashboard orders={orders} products={products} customers={customers} />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 font-inter">
      <Sidebar currentView={currentView} setView={setCurrentView} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <Header viewName={currentView} isOnline={isOnline} isSyncing={isSyncing} />
        
        {showCheckoutSuccess && (
          <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-top-10 duration-500">
             <div className="bg-green-600 text-white px-8 py-4 rounded-3xl shadow-2xl flex items-center space-x-4 border border-green-400/30 ring-8 ring-green-100/50">
               <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                 <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                 </svg>
               </div>
               <span className="font-black uppercase tracking-widest text-sm">Order Successful</span>
             </div>
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 pb-32">
          {renderView()}
        </main>
        
        <LiveAssistant 
          products={products}
          orders={orders}
          customers={customers}
          cart={cart}
          currentView={currentView}
          onAddToCart={addToCart}
          onRemoveFromCart={removeFromCart}
          onUpdateCartQuantity={updateCartQuantity}
          onSwitchView={setCurrentView}
          onCheckInventory={(name) => products.find(p => p.name.toLowerCase().includes(name.toLowerCase()))?.stock}
          onFilterReports={setReportsFilter}
        />
      </div>
    </div>
  );
};

export default App;
