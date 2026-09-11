import { useState, useEffect } from 'react';
import api from '../api/axiosClient';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/authStore';
import { Wallet, Clock, Users, ArrowUpRight, TrendingUp, CheckCircle, X, Loader2 } from 'lucide-react';

export const Dashboard = () => {
  const { user } = useAuthStore();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Cash payment modal state
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showCashModal, setShowCashModal] = useState(false);
  const [cashPassword, setCashPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  useEffect(() => {
    fetchInvoices();
    
    const interval = setInterval(fetchInvoices, 5000); // Poll dashboard to allow Paid status to automatically reflect
    return () => clearInterval(interval);
  }, []);

  const handleCashPayment = async (e) => {
    e.preventDefault();
    if (!cashPassword.trim()) {
      toast.error('Password is required!');
      return;
    }
    setIsSubmitting(true);
    try {
      await api.post(`/payments/${selectedInvoice.id}/manual-pay`, { password: cashPassword });
      toast.success('Invoice successfully authorized as Paid via Cash!');
      setShowCashModal(false);
      setCashPassword('');
      setSelectedInvoice(null);
      fetchInvoices();
    } catch (error) {
      toast.error(error.response?.data || 'Authorization failed');
    } finally {
      setIsSubmitting(false);
    }
  };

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
    <div className="space-y-6 relative">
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
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="font-bold text-slate-800">₹{inv.amount.toLocaleString()}</p>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${inv.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {inv.status}
                  </span>
                </div>
                {inv.status !== 'PAID' && (inv.sellerId === user?.id || inv.seller?.id === user?.id) && (
                  <button 
                    onClick={() => { setSelectedInvoice(inv); setShowCashModal(true); }}
                    className="text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
                  >
                    <CheckCircle size={15} /> Cash Pay
                  </button>
                )}
              </div>
            </div>
          ))}
          {invoices.length === 0 && <p className="text-slate-500 text-center py-8">No recent activity detected.</p>}
        </div>
      </div>

      {/* Cash Authorization Modal */}
      {showCashModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-sm w-full border border-slate-100 relative">
            <button onClick={() => { setShowCashModal(false); setCashPassword(''); setSelectedInvoice(null); }} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 bg-slate-100 p-1.5 rounded-full">
              <X size={18} />
            </button>
            
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <CheckCircle size={22} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">Cash Payment</h3>
                <p className="text-xs text-slate-500">Authorize ₹{selectedInvoice?.amount} offline receipt</p>
              </div>
            </div>
            
            <form onSubmit={handleCashPayment} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Account Password</label>
                <input 
                  type="password" 
                  required 
                  value={cashPassword} 
                  onChange={(e) => setCashPassword(e.target.value)} 
                  placeholder="Enter your password" 
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm font-semibold"
                />
              </div>
              <button disabled={isSubmitting} type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl transition-all shadow-md shadow-emerald-500/20 flex justify-center items-center gap-2 text-sm">
                {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Authorize Cash Receipt'}
              </button>
            </form>
          </div>
        </div>
      )}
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
