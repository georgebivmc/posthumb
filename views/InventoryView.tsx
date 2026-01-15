
import React, { useState, useRef } from 'react';
import { Product } from '../types';

interface InventoryProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
}

const InventoryView: React.FC<InventoryProps> = ({ products, setProducts }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const csvImportRef = useRef<HTMLInputElement>(null);
  const [activeUploadId, setActiveUploadId] = useState<string | null>(null);

  const updateStock = (id: string, newStock: number) => {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, stock: Math.max(0, newStock) } : p));
  };

  const handleImageImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && activeUploadId) {
      const url = URL.createObjectURL(file);
      setProducts(prev => prev.map(p => p.id === activeUploadId ? { ...p, image: url } : p));
      setActiveUploadId(null);
    }
  };

  const triggerUpload = (id: string) => {
    setActiveUploadId(id);
    fileInputRef.current?.click();
  };

  const exportToCSV = () => {
    const headers = ['id', 'name', 'price', 'category', 'stock', 'image'];
    const rows = products.map(p => [
      p.id,
      `"${p.name.replace(/"/g, '""')}"`,
      p.price,
      `"${p.category.replace(/"/g, '""')}"`,
      p.stock,
      p.image
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `saleos_inventory_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCSVImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n');
      const headers = lines[0].toLowerCase().split(',').map(h => h.trim());
      
      const newProducts: Product[] = lines.slice(1).filter(line => line.trim()).map((line, idx) => {
        // Simple CSV parser that handles quotes
        const values = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(',');
        const getVal = (header: string) => {
          const index = headers.indexOf(header);
          if (index === -1) return '';
          return values[index]?.replace(/^"|"$/g, '').trim() || '';
        };

        return {
          id: getVal('id') || `import-${Date.now()}-${idx}`,
          name: getVal('name') || 'Unnamed Product',
          price: parseFloat(getVal('price')) || 0,
          category: getVal('category') || 'General',
          stock: parseInt(getVal('stock')) || 0,
          image: getVal('image') || `https://picsum.photos/seed/${idx}/200`
        };
      });

      if (newProducts.length > 0) {
        setProducts(prev => {
          // Merge logic: Add new, but if ID exists, update
          const merged = [...prev];
          newProducts.forEach(newP => {
            const existingIdx = merged.findIndex(p => p.id === newP.id);
            if (existingIdx !== -1) {
              merged[existingIdx] = newP;
            } else {
              merged.push(newP);
            }
          });
          return merged;
        });
        alert(`Successfully imported ${newProducts.length} products.`);
      }
    };
    reader.readAsText(file);
    // Reset input
    e.target.value = '';
  };

  return (
    <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden animate-in fade-in duration-500">
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImageImport} 
        className="hidden" 
        accept="image/*"
      />
      <input 
        type="file" 
        ref={csvImportRef} 
        onChange={handleCSVImport} 
        className="hidden" 
        accept=".csv"
      />
      
      <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">Stock Management</h3>
          <p className="text-sm text-slate-500 font-medium mt-1">Manage and import high-res product displays and bulk inventory data.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <button 
            onClick={exportToCSV}
            className="px-6 py-3 bg-white border border-slate-200 text-slate-700 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center space-x-2 active:scale-95 shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>Export CSV</span>
          </button>
          
          <button 
            onClick={() => csvImportRef.current?.click()}
            className="px-6 py-3 bg-white border border-slate-200 text-slate-700 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center space-x-2 active:scale-95 shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <span>Import CSV</span>
          </button>

          <button className="bg-indigo-600 text-white px-8 py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-indigo-100 flex items-center space-x-2 transition-all hover:bg-indigo-700 hover:-translate-y-0.5 active:scale-95">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            <span>Add Product</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50/50 border-b border-slate-100">
            <tr>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Display</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Product</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Category</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">Stock</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Status</th>
              <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map(product => (
              <tr key={product.id} className="hover:bg-slate-50/80 transition-colors group">
                <td className="px-8 py-5">
                  <div className="relative w-14 h-14">
                    <img src={product.image} className="w-full h-full rounded-2xl object-cover shadow-sm border border-slate-100" alt="" />
                    <button 
                      onClick={() => triggerUpload(product.id)}
                      className="absolute -bottom-1 -right-1 p-1.5 bg-white border border-slate-200 rounded-xl text-indigo-600 opacity-0 group-hover:opacity-100 transition-all shadow-lg hover:bg-indigo-50"
                      title="Import Image"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                      </svg>
                    </button>
                  </div>
                </td>
                <td className="px-8 py-5">
                  <div className="flex flex-col">
                    <span className="text-sm font-black text-slate-900 tracking-tight">{product.name}</span>
                    <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 w-fit px-2 py-0.5 rounded-lg mt-1">${product.price.toFixed(2)}</span>
                  </div>
                </td>
                <td className="px-8 py-5">
                  <span className="inline-flex px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-[10px] font-black uppercase tracking-widest">{product.category}</span>
                </td>
                <td className="px-8 py-5 text-center">
                  {editingId === product.id ? (
                    <input 
                      type="number" 
                      className="w-20 px-3 py-2 border-2 border-indigo-200 rounded-xl text-sm font-black focus:ring-4 focus:ring-indigo-50 outline-none text-center shadow-inner"
                      value={product.stock}
                      onChange={(e) => updateStock(product.id, parseInt(e.target.value) || 0)}
                      onBlur={() => setEditingId(null)}
                      autoFocus
                    />
                  ) : (
                    <button 
                      onClick={() => setEditingId(product.id)}
                      className="text-sm font-black text-slate-900 hover:text-indigo-600 transition-all flex items-center justify-center space-x-2 mx-auto px-4 py-2 rounded-xl hover:bg-white border border-transparent hover:border-slate-200 shadow-sm group/btn"
                    >
                      <span>{product.stock}</span>
                      <svg className="w-3.5 h-3.5 text-slate-300 group-hover/btn:text-indigo-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                  )}
                </td>
                <td className="px-8 py-5">
                  {product.stock === 0 ? (
                    <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-600 text-[9px] font-black uppercase tracking-widest border border-rose-100 shadow-sm">
                      <span className="w-1.5 h-1.5 bg-rose-600 rounded-full animate-pulse"></span>
                      <span>Stock Empty</span>
                    </span>
                  ) : product.stock < 10 ? (
                    <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-600 text-[9px] font-black uppercase tracking-widest border border-amber-100 shadow-sm">
                      <span className="w-1.5 h-1.5 bg-amber-600 rounded-full"></span>
                      <span>Critical Low</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase tracking-widest border border-emerald-100 shadow-sm">
                      <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full"></span>
                      <span>Stable Stock</span>
                    </span>
                  )}
                </td>
                <td className="px-8 py-5 text-right">
                  <div className="flex items-center justify-end space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => triggerUpload(product.id)} className="p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all" title="Import Display">
                       <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h14a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </button>
                    <button className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all" title="Delete Product">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default InventoryView;
