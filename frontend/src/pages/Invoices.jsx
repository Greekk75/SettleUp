import { useState, useEffect } from 'react';
import api from '../api/axiosClient';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/authStore';
import { FileText, Plus, ExternalLink, Loader2, CheckCircle, X } from 'lucide-react';

export const Invoices = () => {
  const { user } = useAuthStore();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  
  const [buyerPhone, setBuyerPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [dueDate, setDueDate] = useState('');

  // Manual payment state
  const [manualPayInvId, setManualPayInvId] = useState(null);
  const [authPassword, setAuthPassword] = useState('');
  const [isAuthorizing, setIsAuthorizing] = useState(false);

  // Tabs state
  const [activeTab, setActiveTab] = useState('sent'); // 'sent' | 'received'

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const { data } = await api.get('/invoices');
      setInvoices(data.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch (error) {
      toast.error('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      await api.post('/invoices', {
        buyerPhone,
        amount: parseFloat(amount),
        dueDate: dueDate || new Date(new Date().setDate(new Date().getDate() + 7)).toISOString().split('T')[0],
        description: desc
      });
      toast.success('Invoice created & sent to chat!');
      fetchInvoices();
      setBuyerPhone('');
      setAmount('');
      setDesc('');
    } catch (error) {
      toast.error('Failed to create invoice');
    } finally {
      setIsCreating(false);
    }
  };

  const handleManualPayment = async (e) => {
    e.preventDefault();
    if (!authPassword.trim()) {
      toast.error('Password is required!');
      return;
    }
    setIsAuthorizing(true);
    try {
      await api.post(`/payments/${manualPayInvId}/manual-pay`, { password: authPassword });
      toast.success('Payment successfully recorded as Cash!');
      setManualPayInvId(null);
      setAuthPassword('');
      fetchInvoices();
    } catch (error) {
      toast.error(error.response?.data || 'Authorization failed');
    } finally {
      setIsAuthorizing(false);
    }
  };

  return (
    <div className="space-y-6 relative">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Plus className="text-primary" /> Create Quick Invoice
        </h3>
        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-600">Customer Phone</label>
            <input required placeholder="eg: 9876543210" value={buyerPhone} onChange={e=>setBuyerPhone(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 outline-none font-mono text-sm" />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-600">Amount (₹)</label>
            <input type="number" required value={amount} onChange={e=>setAmount(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 outline-none" />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-600">Description</label>
            <input required value={desc} onChange={e=>setDesc(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 outline-none" />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-600">Due Date</label>
            <input type="date" required value={dueDate} onChange={e=>setDueDate(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 outline-none text-sm" />
          </div>
          <button disabled={isCreating} type="submit" className="h-[46px] bg-primary text-white font-semibold rounded-xl hover:bg-primary-hover transition-colors shadow-lg shadow-primary/30 flex items-center justify-center col-span-1 md:col-span-4 mt-2">
            {isCreating ? <Loader2 className="animate-spin" /> : 'Generate Invoice'}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Tabs Header */}
        <div className="flex border-b border-slate-200 bg-slate-50/50">
          <button 
            onClick={() => setActiveTab('sent')} 
            className={`px-6 py-4 font-semibold text-sm transition-all relative ${activeTab === 'sent' ? 'text-primary' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Sent Invoices
            {activeTab === 'sent' && <div className="absolute bottom-0 left-0 w-full h-[2px] bg-primary rounded-t-full"></div>}
          </button>
          <button 
            onClick={() => setActiveTab('received')} 
            className={`px-6 py-4 font-semibold text-sm transition-all relative ${activeTab === 'received' ? 'text-primary' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
          >
            Received Invoices
            {activeTab === 'received' && <div className="absolute bottom-0 left-0 w-full h-[2px] bg-primary rounded-t-full"></div>}
          </button>
        </div>

        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="p-4 font-semibold text-slate-600">Date</th>
              <th className="p-4 font-semibold text-slate-600">{activeTab === 'sent' ? 'Billed To (Client)' : 'Billed By (Seller)'}</th>
              <th className="p-4 font-semibold text-slate-600">Amount</th>
              <th className="p-4 font-semibold text-slate-600">Status</th>
              <th className="p-4 font-semibold text-slate-600">Action</th>
            </tr>
          </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? <tr><td colSpan="5" className="p-8 text-center text-slate-400">Loading...</td></tr> : 
               invoices
                .filter(inv => activeTab === 'sent' ? inv.sellerId === user?.id : inv.buyerId === user?.id)
                .map(inv => (
                <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4 text-slate-600">{new Date(inv.createdAt).toLocaleDateString()}</td>
                  <td className="p-4">
                    <p className="font-semibold text-slate-800">{activeTab === 'sent' ? inv.buyerName : inv.sellerName}</p>
                    <p className="text-xs text-slate-400">{activeTab === 'sent' ? `Phone: ${inv.description || 'N/A'}` : `Ref: ${inv.description}`}</p>
                  </td>
                  <td className="p-4 font-bold text-slate-800">₹{inv.amount}</td>
                  <td className="p-4">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                      inv.status === 'PAID' || inv.status === 'SUCCESS'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : inv.status === 'REFUNDED'
                        ? 'bg-purple-50 text-purple-700 border-purple-200'
                        : inv.status === 'FAILED'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="p-4">
                    {inv.status !== 'PAID' && (
                      <div className="flex items-center gap-3">
                        {inv.buyerId === user?.id && inv.razorpayPaymentLinkId && (
                          <a href={inv.razorpayPaymentLinkId} target="_blank" rel="noreferrer" className="text-primary hover:text-primary-hover flex items-center gap-1 font-semibold text-sm bg-primary/10 px-3 py-1.5 rounded-lg transition-colors">
                            Pay Now <ExternalLink size={14} />
                          </a>
                        )}
                        
                        {inv.sellerId === user?.id && (
                          <button onClick={() => setManualPayInvId(inv.id)} className="text-emerald-600 hover:text-emerald-700 flex items-center gap-1 font-semibold text-sm bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors border border-emerald-200">
                            <CheckCircle size={14} /> Mark as Cash Paid
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {invoices.filter(inv => activeTab === 'sent' ? inv.sellerId === user?.id : inv.buyerId === user?.id).length === 0 && !loading && (
                <tr>
                  <td colSpan="5" className="p-8 text-center text-slate-500 font-medium">No {activeTab} invoices found.</td>
                </tr>
              )}
            </tbody>
        </table>
      </div>

      {/* Password Authorization Modal */}
      {manualPayInvId && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-sm w-full border border-slate-100 relative">
            <button onClick={() => { setManualPayInvId(null); setAuthPassword(''); }} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Authorize Payment</h3>
            <p className="text-sm text-slate-500 mb-6">You are permanently marking this invoice as Paid via Cash. Please confirm your account password.</p>
            
            <form onSubmit={handleManualPayment} className="space-y-4">
              <input 
                type="password" 
                required 
                value={authPassword} 
                onChange={(e) => setAuthPassword(e.target.value)} 
                placeholder="Enter your password" 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 outline-none"
              />
              <button disabled={isAuthorizing} type="submit" className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-emerald-500/30 flex justify-center items-center">
                {isAuthorizing ? <Loader2 className="animate-spin" /> : 'Confirm Cash Payment'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
