import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosClient';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import { Lock, Phone, Loader2 } from 'lucide-react';

export const Login = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('1234567892');
  const [password, setPassword] = useState('Anshul@123');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuthStore();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (isRegister) {
        const response = await api.post('/auth/register', { name, phone, email, password });
        const { token, id, phone: rPhone, bankAccount, ifscCode } = response.data;
        login({ id, name, phone: rPhone, email, bankAccount, ifscCode }, token);
        toast.success('Account created successfully!');
      } else {
        const response = await api.post('/auth/login', {}, {
          auth: { username: phone, password: password }
        });
        const { token, id, name: rName, phone: rPhone, email: rEmail, bankAccount, ifscCode } = response.data;
        login({ id, name: rName, phone: rPhone, email: rEmail, bankAccount, ifscCode }, token);
        toast.success('Welcome back!');
      }
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data || 'Access Denied');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] sm:p-10 p-6 border border-slate-100">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-black bg-gradient-to-r from-primary to-indigo-600 bg-clip-text text-transparent mb-2">SettleUp</h1>
          <p className="text-slate-500 font-medium">B2B Invoicing & Chat Platform</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {isRegister && (
            <>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">Full Name</label>
                <div className="relative">
                  <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" placeholder="John Doe" required />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">Email (Optional)</label>
                <div className="relative">
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none" placeholder="john@example.com" />
                </div>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-slate-700">Phone Number</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Phone size={18} />
              </div>
              <input 
                type="text" 
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none font-medium"
                placeholder="Enter registered phone"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-slate-700">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock size={18} />
              </div>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none font-medium"
                placeholder="Enter password"
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-primary hover:bg-primary-hover text-white font-semibold py-3.5 rounded-xl transition-all shadow-lg shadow-primary/30 flex justify-center items-center gap-2 mt-4"
          >
            {isLoading ? <Loader2 size={20} className="animate-spin" /> : (isRegister ? 'Create Account' : 'Sign In securely')}
          </button>
        </form>
        
        <div className="mt-6 text-center text-sm font-medium text-slate-600">
          {isRegister ? "Already have an account? " : "Don't have an account? "}
          <button type="button" onClick={() => setIsRegister(!isRegister)} className="text-primary hover:underline font-bold">
            {isRegister ? 'Sign in instead' : 'Register completely free'}
          </button>
        </div>
      </div>
    </div>
  );
};
