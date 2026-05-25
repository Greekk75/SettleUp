import { useState, useEffect } from 'react';
import api from '../api/axiosClient';
import { Wallet, Clock, Users, ArrowUpRight, TrendingUp } from 'lucide-react';

export const Dashboard = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInvoices = async () => {
      try {
        const { data } = await api.get('/invoices');
        setInvoices(data);
        
        // Due Date Check logic
        data.forEach(inv => {
          if (inv.status === 'PENDING' && inv.dueDate) {
             const daysLeft = Math.ceil((new Date(inv.dueDate) - new Date()) / (1000 * 60 * 60 * 24));
             if (daysLeft === 2) toast(`Urgent: Invoice ₹${inv.amount} for ${inv.buyerName} is due in 2 days!`, { icon: '⚠️' });
             if (daysLeft === 1) toast.error(`CRITICAL: Invoice ₹${inv.amount} for ${inv.buyerName} is due TOMORROW!`);
             if (daysLeft === 0) toast.error(`Invoice ₹${inv.amount} for ${inv.buyerName} is DUE TODAY!`);
          }
        });

      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchInvoices();
    
    const interval = setInterval(fetchInvoices, 5000); // Poll dashboard to allow Paid status to automatically reflect
    return () => clearInterval(interval);
  }, []);

  const totalReceived = invoices
    .filter(i => i.status === 'PAID')
    .reduce((sum, i) => sum + i.amount, 0);

  const totalPending = invoices
    .filter(i => i.status === 'PENDING')
    .reduce((sum, i) => sum + i.amount, 0);
    
  const uniqueCustomers = new Set(invoices.map(i => i.buyerId)).size;

  if (loading) return <div className="animate-pulse space-y-6">
    <div className="h-32 bg-slate-200 rounded-2xl w-full"></div>
  </div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Total Received" value={`₹${totalReceived.toLocaleString()}`} icon={<Wallet className="text-emerald-500" />} trend="+12.5%" />
        <StatCard title="Pending Outstanding" value={`₹${totalPending.toLocaleString()}`} icon={<Clock className="text-amber-500" />} />
        <StatCard title="Active Customers" value={uniqueCustomers} icon={<Users className="text-blue-500" />} />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h3 className="text-lg font-bold text-slate-800 mb-4">Recent Activity</h3>
        <div className="space-y-4">
          {invoices.slice(0, 5).map(inv => (
            <div key={inv.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-full ${inv.status === 'PAID' ? 'bg-emerald-100' : 'bg-amber-100'}`}>
                  {inv.status === 'PAID' ? <TrendingUp className="text-emerald-600" size={20}/> : <Clock className="text-amber-600" size={20}/>}
                </div>
                <div>
                  <p className="font-semibold text-slate-800">Invoice to {inv.buyerName}</p>
                  <p className="text-sm text-slate-500">{new Date(inv.createdAt || inv.dueDate).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-slate-800">₹{inv.amount.toLocaleString()}</p>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${inv.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                  {inv.status}
                </span>
              </div>
            </div>
          ))}
          {invoices.length === 0 && <p className="text-slate-500 text-center py-8">No recent activity detected.</p>}
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, trend }) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start justify-between hover:shadow-md transition-shadow">
    <div>
      <p className="text-sm font-semibold text-slate-500 mb-1">{title}</p>
      <h3 className="text-3xl font-black text-slate-800">{value}</h3>
      {trend && <p className="text-xs font-medium text-emerald-600 flex items-center gap-1 mt-2">
        <ArrowUpRight size={14} /> {trend} this month
      </p>}
    </div>
    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
      {icon}
    </div>
  </div>
);
