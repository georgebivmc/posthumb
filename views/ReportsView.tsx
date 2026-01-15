
import React from 'react';
import { Order } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

interface ReportsProps {
  orders: Order[];
  searchQuery?: string;
}

const ReportsView: React.FC<ReportsProps> = ({ orders, searchQuery = '' }) => {
  // Aggregate sales by payment method
  const paymentMethodData = [
    { name: 'Cash', value: orders.filter(o => o.paymentMethod === 'cash').reduce((sum, o) => sum + o.total, 0) },
    { name: 'Card', value: orders.filter(o => o.paymentMethod === 'card').reduce((sum, o) => sum + o.total, 0) },
    { name: 'UPI', value: orders.filter(o => o.paymentMethod === 'upi').reduce((sum, o) => sum + o.total, 0) },
  ].filter(d => d.value > 0);

  const COLORS = ['#4f46e5', '#818cf8', '#c7d2fe'];

  // Mock hourly data
  const hourlyData = [
    { hour: '08:00', sales: 120 },
    { hour: '10:00', sales: 450 },
    { hour: '12:00', sales: 890 },
    { hour: '14:00', sales: 670 },
    { hour: '16:00', sales: 340 },
    { hour: '18:00', sales: 980 },
    { hour: '20:00', sales: 1100 },
  ];

  // Filter orders based on search query
  const filteredOrders = orders.filter(order => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const matchesId = order.id.toLowerCase().includes(q);
    const matchesCustomer = order.customerName?.toLowerCase().includes(q);
    const matchesDate = order.date.includes(q);
    return matchesId || matchesCustomer || matchesDate;
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales by Payment Method */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="text-xl font-bold text-slate-900 mb-8">Payment Distribution</h3>
          <div className="h-[300px]">
             {paymentMethodData.length > 0 ? (
               <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                   <Pie
                     data={paymentMethodData}
                     cx="50%"
                     cy="50%"
                     innerRadius={60}
                     outerRadius={100}
                     paddingAngle={5}
                     dataKey="value"
                   >
                     {paymentMethodData.map((entry, index) => (
                       <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                     ))}
                   </Pie>
                   <Tooltip cursor={{fill: 'transparent'}} contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                 </PieChart>
               </ResponsiveContainer>
             ) : (
               <div className="h-full flex items-center justify-center text-slate-400 text-sm font-medium">
                 No payment data available yet
               </div>
             )}
          </div>
          <div className="mt-4 flex justify-center space-x-6">
            {paymentMethodData.map((d, i) => (
              <div key={d.name} className="flex items-center space-x-2">
                <div className="w-3 h-3 rounded-full" style={{backgroundColor: COLORS[i]}}></div>
                <span className="text-xs font-bold text-slate-600">{d.name} (${d.value.toFixed(2)})</span>
              </div>
            ))}
          </div>
        </div>

        {/* Hourly Sales Performance */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="text-xl font-bold text-slate-900 mb-8">Hourly Performance</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 11}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 11}} />
                <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                <Bar dataKey="sales" fill="#4f46e5" radius={[6, 6, 0, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Full Transaction History Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
           <div>
             <h3 className="text-xl font-bold text-slate-900">Transaction History</h3>
             {searchQuery && (
               <p className="text-xs text-indigo-600 font-bold mt-1 uppercase tracking-wider">
                 Filtered by: "{searchQuery}"
               </p>
             )}
           </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Order ID</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Customer</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date & Time</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Items</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Method</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map(order => (
                <tr key={order.id} className="hover:bg-slate-50 transition-colors animate-in fade-in duration-300">
                  <td className="px-6 py-4 text-sm font-black text-slate-900">{order.id}</td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-600">{order.customerName || 'Walk-in'}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    {new Date(order.date).toLocaleDateString()} {new Date(order.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-indigo-600">
                    {order.items.reduce((sum, i) => sum + i.quantity, 0)} items
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-black uppercase text-slate-500">{order.paymentMethod}</span>
                  </td>
                  <td className="px-6 py-4 text-right text-sm font-black text-slate-900">
                    ${order.total.toFixed(2)}
                  </td>
                </tr>
              ))}
              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 font-medium">
                    {searchQuery ? `No orders found for "${searchQuery}"` : 'No sales recorded yet'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ReportsView;
