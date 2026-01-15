
import React from 'react';
import { Table } from '../types';

interface TablesProps {
  tables: Table[];
  setTables: React.Dispatch<React.SetStateAction<Table[]>>;
}

const TablesView: React.FC<TablesProps> = ({ tables, setTables }) => {
  const toggleStatus = (id: string) => {
    setTables(prev => prev.map(t => {
      if (t.id === id) {
        const nextStatus: Table['status'] = 
          t.status === 'available' ? 'occupied' : 
          t.status === 'occupied' ? 'reserved' : 'available';
        return { ...t, status: nextStatus };
      }
      return t;
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="text-xs font-bold text-slate-600">Available</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
            <span className="text-xs font-bold text-slate-600">Occupied</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-amber-500"></div>
            <span className="text-xs font-bold text-slate-600">Reserved</span>
          </div>
        </div>
        <button className="text-sm font-bold text-indigo-600 bg-indigo-50 px-4 py-2 rounded-xl hover:bg-indigo-100 transition-colors">
          Floor Settings
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-6">
        {tables.map(table => (
          <button
            key={table.id}
            onClick={() => toggleStatus(table.id)}
            className={`aspect-square rounded-[2rem] p-6 flex flex-col items-center justify-center transition-all hover:scale-105 active:scale-95 border-4 ${
              table.status === 'available' ? 'bg-white border-green-100 shadow-lg shadow-green-50' :
              table.status === 'occupied' ? 'bg-indigo-600 border-indigo-500 shadow-xl shadow-indigo-100' :
              'bg-white border-amber-100 shadow-lg shadow-amber-50'
            }`}
          >
            <span className={`text-[10px] font-black uppercase tracking-widest mb-1 ${
              table.status === 'occupied' ? 'text-indigo-200' : 'text-slate-400'
            }`}>Table</span>
            <span className={`text-4xl font-black mb-2 ${
              table.status === 'occupied' ? 'text-white' : 'text-slate-900'
            }`}>{table.number}</span>
            <div className={`mt-2 px-3 py-1 rounded-full text-[10px] font-black uppercase ${
              table.status === 'available' ? 'bg-green-100 text-green-700' :
              table.status === 'occupied' ? 'bg-indigo-500 text-white' :
              'bg-amber-100 text-amber-700'
            }`}>
              {table.capacity} Seater
            </div>
          </button>
        ))}
        
        {/* Add New Table Placeholder */}
        <button className="aspect-square rounded-[2rem] border-4 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-300 hover:text-slate-400 hover:border-slate-300 transition-all">
          <svg className="w-10 h-10 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          <span className="text-xs font-bold uppercase tracking-wider">New Table</span>
        </button>
      </div>
    </div>
  );
};

export default TablesView;
