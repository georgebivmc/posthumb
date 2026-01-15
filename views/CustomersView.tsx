
import React from 'react';
import { Customer } from '../types';

interface CustomersProps {
  customers: Customer[];
}

const CustomersView: React.FC<CustomersProps> = ({ customers }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {customers.map(customer => (
        <div key={customer.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500 overflow-hidden">
                <img src={`https://picsum.photos/seed/${customer.id}/100`} alt="" className="w-full h-full object-cover" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900">{customer.name}</h4>
                <p className="text-xs text-slate-500 font-medium">Customer ID: {customer.id}</p>
              </div>
            </div>
            <button className="p-2 text-slate-400 hover:text-slate-600 bg-slate-50 rounded-xl">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
              </svg>
            </button>
          </div>
          
          <div className="space-y-3 mb-6">
            <div className="flex items-center space-x-3 text-slate-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <span className="text-sm">{customer.email}</span>
            </div>
            <div className="flex items-center space-x-3 text-slate-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              <span className="text-sm">{customer.phone}</span>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Purchases</p>
              <p className="text-lg font-black text-slate-900">${customer.totalSpent.toLocaleString()}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Status</p>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${customer.totalSpent > 1000 ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-600'}`}>
                {customer.totalSpent > 1000 ? 'VIP Member' : 'Regular'}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default CustomersView;
