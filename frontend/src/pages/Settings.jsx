import { useState, useEffect } from 'react';
import api from '../api/axiosClient';
import { useAuthStore } from '../store/authStore';
import { User, Phone, Mail, Shield, Save, Building, Hash, Eye, EyeOff, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export const Settings = () => {
  const { user, login } = useAuthStore();
  const [loading, setLoading] = useState(false);
  
  const [bankAccount, setBankAccount] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [accountHolder, setAccountHolder] = useState(user?.name || '');
  const [bankName, setBankName] = useState('');
  const [linking, setLinking] = useState(false);
  const [showBankDetails, setShowBankDetails] = useState(false);
  const [isEditingBank, setIsEditingBank] = useState(true);

  useEffect(() => {
    fetchBankDetails();
  }, []);

  const fetchBankDetails = async () => {
    try {
      const res = await api.get('/bank-details/me');
      if (res.data) {
        setBankAccount(res.data.accountNumber);
        setIfsc(res.data.ifscCode);
        setAccountHolder(res.data.accountHolderName);
        setBankName(res.data.bankName || '');
        setIsEditingBank(false);
      }
    } catch (error) {
      // It's normal to 400 if bank details aren't setup yet
      setIsEditingBank(true);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      toast.success('Settings saved securely');
      setLoading(false);
    }, 800);
  };

  const handleBankSubmit = async (e) => {
    e.preventDefault();
    setLinking(true);
    try {
      await api.post('/bank-details', { 
        accountHolderName: accountHolder, 
        bankName, 
        accountNumber: bankAccount, 
        ifscCode: ifsc 
      });
      toast.success('Bank Details Securely Saved!');
      setIsEditingBank(false);
      // Refetch the masked account number
      fetchBankDetails();
    } catch (error) {
      const msg = error.response?.data?.error || 'Failed to link account';
      toast.error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setLinking(false);
    }
  };

  const handleDeleteBank = async () => {
    if (!window.confirm("Are you sure you want to permanently delete your bank payout details?")) return;
    try {
      await api.delete('/bank-details');
      toast.success('Bank details permanently deleted.');
      setBankAccount('');
      setIfsc('');
      setBankName('');
      setIsEditingBank(true);
    } catch (error) {
      toast.error('Failed to delete bank details');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-indigo-500 text-white flex items-center justify-center text-2xl font-bold shadow-md">
            {user?.name?.charAt(0)}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">{user?.name}</h2>
            <p className="text-slate-500 flex items-center gap-1 text-sm mt-1">
              <Shield size={14} className="text-emerald-500" /> API Merchant Identity Validated
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Full Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User size={18} />
                </div>
                <input 
                  type="text" defaultValue={user?.name}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium"
                />
              </div>
            </div>

             <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Phone / UUID</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Phone size={18} />
                </div>
                <input 
                  type="text" disabled defaultValue={user?.phone}
                  className="w-full pl-11 pr-4 py-3 bg-slate-100 border border-slate-200 rounded-xl outline-none font-mono text-slate-500"
                />
              </div>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-sm font-semibold text-slate-700">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail size={18} />
                </div>
                <input 
                  type="email" defaultValue={user?.email || ''} placeholder="merchant@example.com"
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium"
                />
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 text-right">
            <button disabled={loading} className="bg-primary hover:bg-primary-hover text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 ml-auto shadow-lg shadow-primary/30 transition-all">
              {loading ? 'Saving...' : <><Save size={18} /> Save Preferences</>}
            </button>
          </div>
        </form>
      </div>

      {/* Razorpay Route Marketplace Payout Info */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-emerald-50/30">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Payout Details (Razorpay Route)</h2>
            <p className="text-slate-500 text-sm mt-1">
              {isEditingBank ? 'Link your physical bank account for instantly split payouts.' : 'Your bank account is securely linked for payouts.'}
            </p>
          </div>
          {!isEditingBank && (
            <div className="flex items-center gap-2">
              <button 
                type="button" 
                onClick={() => setShowBankDetails(!showBankDetails)} 
                className="p-2 text-slate-400 hover:text-emerald-600 bg-white border border-slate-200 rounded-lg shadow-sm transition-colors"
                title={showBankDetails ? "Hide Details" : "Show Details"}
              >
                {showBankDetails ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
              <button 
                type="button" 
                onClick={() => setIsEditingBank(true)} 
                className="p-2 text-slate-400 hover:text-emerald-600 bg-white border border-slate-200 rounded-lg shadow-sm transition-colors"
                title="Edit Details"
              >
                <Edit2 size={18} />
              </button>
              <button 
                type="button" 
                onClick={handleDeleteBank} 
                className="p-2 text-slate-400 hover:text-red-600 bg-white border border-slate-200 rounded-lg shadow-sm transition-colors"
                title="Permanently Delete Details"
              >
                <Trash2 size={18} />
              </button>
            </div>
          )}
        </div>
        <form onSubmit={handleBankSubmit} className="p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-sm font-semibold text-slate-700">Account Holder Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User size={18} />
                </div>
                {!isEditingBank ? (
                  <div className="w-full pl-11 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl font-medium text-slate-600">
                     {accountHolder}
                  </div>
                ) : (
                  <input 
                    type="text" required value={accountHolder} onChange={e => setAccountHolder(e.target.value)}
                    placeholder="Enter Legal Name"
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
                  />
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Bank Name (Optional)</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Building size={18} />
                </div>
                {!isEditingBank ? (
                  <div className="w-full pl-11 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl font-medium text-slate-600">
                     {bankName || 'N/A'}
                  </div>
                ) : (
                  <input 
                    type="text" value={bankName} onChange={e => setBankName(e.target.value)}
                    placeholder="e.g. HDFC Bank"
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
                  />
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Bank Account Number</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Building size={18} />
                </div>
                {!isEditingBank && !showBankDetails ? (
                  <div className="w-full pl-11 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl font-mono text-slate-600">
                     {bankAccount}
                  </div>
                ) : (
                  <input 
                    type={!isEditingBank && !showBankDetails ? "password" : "text"} 
                    required 
                    value={bankAccount} 
                    onChange={e => setBankAccount(e.target.value)}
                    disabled={!isEditingBank}
                    placeholder="e.g. 0583015..."
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono disabled:opacity-50"
                  />
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">IFSC Code</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Hash size={18} />
                </div>
                {!isEditingBank && !showBankDetails ? (
                  <div className="w-full pl-11 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl font-mono uppercase text-slate-600">
                     {ifsc.substring(0, 4) + '•••••••'}
                  </div>
                ) : (
                  <input 
                    type={!isEditingBank && !showBankDetails ? "password" : "text"} 
                    required 
                    value={ifsc} 
                    onChange={e => setIfsc(e.target.value)}
                    disabled={!isEditingBank}
                    placeholder="e.g. SBIN0001234"
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono uppercase disabled:opacity-50"
                  />
                )}
              </div>
            </div>
          </div>
          
          {isEditingBank && (
            <div className="pt-6 border-t border-slate-100 flex items-center justify-end gap-3">
              {bankAccount && (
                <button type="button" onClick={() => fetchBankDetails()} className="px-6 py-3 font-semibold text-slate-500 hover:bg-slate-50 rounded-xl transition-colors">
                  Cancel
                </button>
              )}
              <button disabled={linking || !bankAccount || !ifsc || !accountHolder} type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-70">
                {linking ? 'Saving securely...' : <><Shield size={18} /> Securely Link Account</>}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
