import React, { useState, useEffect } from 'react';
import { Product, CartItem } from '../types';

interface POSProps {
  products: Product[];
  cart: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (id: string) => void;
  updateCartQuantity: (id: string, delta: number) => void;
  onCheckout: (payment: 'cash' | 'card' | 'upi') => void;
}

interface Alert {
  id: number;
  message: string;
  productName: string;
  stock: number;
}

const POSView: React.FC<POSProps> = ({ products, cart, addToCart, removeFromCart, updateCartQuantity, onCheckout }) => {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [alerts, setAlerts] = useState<Alert[]>([]);

  const categories = ['All', ...Array.from(new Set(products.map(p => p.category)))];
  
  const filteredProducts = products.filter(p => {
    const matchesCat = activeCategory === 'All' || p.category === activeCategory;
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  const handleAddToCart = (product: Product) => {
    // Check for low stock alert
    if (product.stock > 0 && product.stock <= 10) {
      const newAlert: Alert = {
        id: Date.now(),
        message: `Critically low: Only ${product.stock} left.`,
        productName: product.name,
        stock: product.stock
      };
      setAlerts(prev => [...prev, newAlert]);
      
      // Auto-remove alert after 4 seconds
      setTimeout(() => {
        setAlerts(prev => prev.filter(a => a.id !== newAlert.id));
      }, 4000);
    }
    
    addToCart(product);
  };

  return (
    <div className="flex flex-col lg:flex-row h-full gap-6 relative">
      {/* Real-time Alerts Overlay - Stacked Toast Style */}
      <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center space-y-3 pointer-events-none">
        {alerts.map(alert => (
          <div 
            key={alert.id}
            className="pointer-events-auto bg-slate-900 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center space-x-4 animate-in slide-in-from-top-4 fade-in duration-300 border border-white/10 ring-1 ring-slate-900/50"
          >
            <div className="flex-shrink-0 w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center text-slate-900">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="pr-4">
              <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest mb-0.5">Inventory Sync</p>
              <p className="text-sm font-bold truncate max-w-[200px]">{alert.productName}: {alert.message}</p>
            </div>
            <button 
              onClick={() => setAlerts(prev => prev.filter(a => a.id !== alert.id))}
              className="p-1 hover:bg-white/10 rounded-lg transition-colors"
            >
              <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      {/* Product Grid Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="mb-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                  activeCategory === cat 
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100 ring-4 ring-indigo-50' 
                    : 'bg-white text-slate-500 border border-slate-200 hover:border-indigo-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="relative">
            <input
              type="text"
              placeholder="Quick search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-50 transition-all outline-none text-sm font-medium shadow-sm"
            />
            <svg className="w-5 h-5 text-slate-400 absolute left-4 top-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 pr-2">
          {filteredProducts.map(p => (
            <button
              key={p.id}
              onClick={() => handleAddToCart(p)}
              disabled={p.stock === 0}
              className={`group bg-white rounded-3xl border border-slate-200 p-3 text-left transition-all hover:shadow-xl hover:-translate-y-1 active:scale-95 flex flex-col h-full ${p.stock === 0 ? 'opacity-50 grayscale cursor-not-allowed' : 'hover:border-indigo-100'}`}
            >
              <div className="relative aspect-square mb-3 overflow-hidden rounded-2xl bg-slate-100">
                <img src={p.image} alt={p.name} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                {p.stock <= 10 && p.stock > 0 && (
                  <span className="absolute top-2 right-2 bg-amber-500 text-white text-[9px] font-black px-2 py-1 rounded-lg uppercase shadow-lg ring-2 ring-white animate-pulse">Low Stock</span>
                )}
                {p.stock === 0 && (
                  <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center">
                    <span className="text-white text-[10px] font-black uppercase tracking-widest border border-white/30 px-3 py-1 rounded-full">Sold Out</span>
                  </div>
                )}
              </div>
              <div className="px-1 flex flex-col h-full">
                <p className="text-[10px] font-black text-indigo-600 mb-1 uppercase tracking-[0.15em]">{p.category}</p>
                <h4 className="font-bold text-slate-900 text-sm mb-2 line-clamp-2 leading-tight flex-1">{p.name}</h4>
                <div className="flex items-center justify-between mt-auto">
                   <p className="text-base font-black text-slate-900">${p.price.toFixed(2)}</p>
                   <div className="w-7 h-7 bg-slate-50 rounded-full flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                     <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" />
                     </svg>
                   </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Cart Area */}
      <div className="w-full lg:w-[400px] bg-white border border-slate-200 rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden shrink-0 h-full lg:h-auto border-t-8 border-t-indigo-600">
        <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">Cart</h3>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">{cart.reduce((s,i) => s+i.quantity, 0)} Units Selected</p>
          </div>
          <button 
            onClick={() => cart.forEach(i => removeFromCart(i.id))}
            className="text-[10px] font-black uppercase text-rose-500 hover:bg-rose-50 px-3 py-2 rounded-xl transition-all"
          >
            Clear All
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 py-20 text-center">
              <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-6 text-slate-200">
                <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <h4 className="text-slate-900 font-bold mb-1">Queue is empty</h4>
              <p className="text-xs font-medium max-w-[200px] leading-relaxed">Select products from the grid to build a customer order.</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.id} className="flex items-center space-x-4 group animate-in slide-in-from-right-4 duration-300">
                <div className="relative w-16 h-16 shrink-0 rounded-2xl overflow-hidden shadow-sm">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  {item.stock <= 10 && (
                    <div className="absolute inset-0 bg-amber-500/10 flex items-end">
                      <div className="w-full bg-amber-500 h-1"></div>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h5 className="text-sm font-black text-slate-900 truncate leading-tight mb-0.5">{item.name}</h5>
                  <div className="flex items-center space-x-2">
                    <p className="text-sm font-bold text-indigo-600">${(item.price * item.quantity).toFixed(2)}</p>
                    {item.stock <= 10 && (
                      <span className="text-[9px] font-black text-amber-500 uppercase tracking-tighter">Low Inv</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-3 bg-slate-100 rounded-xl p-1.5 ring-1 ring-slate-200/50">
                  <button 
                    onClick={() => updateCartQuantity(item.id, -1)}
                    className="w-8 h-8 flex items-center justify-center bg-white rounded-lg shadow-sm text-slate-600 hover:text-rose-500 transition-all active:scale-90"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M20 12H4" />
                    </svg>
                  </button>
                  <span className="text-sm font-black w-4 text-center text-slate-900">{item.quantity}</span>
                  <button 
                    onClick={() => handleAddToCart(item)}
                    className="w-8 h-8 flex items-center justify-center bg-white rounded-lg shadow-sm text-slate-600 hover:text-indigo-600 transition-all active:scale-90"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                    </svg>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-8 bg-slate-50 border-t border-slate-200 space-y-6">
          <div className="space-y-3">
            <div className="flex justify-between text-xs font-bold uppercase tracking-widest">
              <span className="text-slate-400">Subtotal</span>
              <span className="text-slate-900">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs font-bold uppercase tracking-widest">
              <span className="text-slate-400">Service Tax</span>
              <span className="text-slate-900">${tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between pt-4 border-t border-slate-200">
              <span className="text-lg font-black text-slate-900 uppercase">Grand Total</span>
              <span className="text-2xl font-black text-indigo-600">${total.toFixed(2)}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
             <PaymentButton label="Cash" type="cash" onClick={() => onCheckout('cash')} icon="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
             <PaymentButton label="Card" type="card" onClick={() => onCheckout('card')} icon="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
             <PaymentButton label="UPI" type="upi" onClick={() => onCheckout('upi')} icon="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </div>
          
          <button 
            disabled={cart.length === 0}
            onClick={() => onCheckout('card')}
            className="w-full py-5 bg-slate-900 hover:bg-black disabled:bg-slate-300 text-white rounded-3xl font-black text-lg shadow-2xl transition-all flex items-center justify-center space-x-3 group active:scale-[0.98]"
          >
            <span>Complete Order</span>
            <svg className="w-6 h-6 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

interface PaymentBtnProps {
  label: string;
  type: string;
  icon: string;
  onClick: () => void;
}

const PaymentButton: React.FC<PaymentBtnProps> = ({ label, onClick, icon }) => (
  <button 
    onClick={onClick}
    className="flex flex-col items-center justify-center p-4 bg-white border border-slate-200 rounded-2xl hover:border-indigo-600 hover:bg-indigo-50 transition-all group shadow-sm active:scale-95"
  >
    <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center mb-2 group-hover:bg-indigo-600 group-hover:text-white text-slate-500 transition-all">
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={icon} />
      </svg>
    </div>
    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest group-hover:text-indigo-700 transition-colors">{label}</span>
  </button>
);

export default POSView;
