import { useState, useEffect, useRef } from 'react';
import { Navigate, Outlet, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import api from '../api/axiosClient';
import { Home, MessageSquare, FileText, PieChart, Settings, LogOut, Bell, AlertTriangle } from 'lucide-react';

const Sidebar = () => {
  const { pathname } = useLocation();
  const { logout } = useAuthStore();
  
  const navItems = [
    { name: 'Dashboard', path: '/', icon: <Home size={20} /> },
    { name: 'Chats', path: '/chat', icon: <MessageSquare size={20} /> },
    { name: 'Invoices', path: '/invoices', icon: <FileText size={20} /> },
    { name: 'Reports', path: '/reports', icon: <PieChart size={20} /> },
    { name: 'Settings', path: '/settings', icon: <Settings size={20} /> },
  ];

  return (
    <div className="w-64 bg-white border-r border-slate-200 flex flex-col h-screen fixed top-0 left-0">
      <div className="p-6">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-indigo-600 bg-clip-text text-transparent">SettleUp</h1>
      </div>
      
      <nav className="flex-1 px-4 space-y-2 mt-4">
        {navItems.map((item) => {
          const isActive = pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path));
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive ? 'bg-primary/10 text-primary font-medium' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}
            >
              <div className={`${isActive ? 'text-primary' : 'text-slate-400'}`}>{item.icon}</div>
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-100">
        <button 
          onClick={logout}
          className="flex items-center w-full gap-3 px-4 py-3 rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </div>
  );
};

const Header = () => {
  const { user } = useAuthStore();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notifRef = useRef(null);

  useEffect(() => {
    const fetchNotifs = async () => {
      try {
        const { data } = await api.get('/invoices');
        const notifs = [];
        data.forEach(inv => {
          if (inv.status === 'PENDING' && inv.dueDate) {
             const daysLeft = Math.ceil((new Date(inv.dueDate) - new Date()) / (1000 * 60 * 60 * 24));
             if (daysLeft === 2) notifs.push({ id: inv.id, type: 'warning', msg: `Invoice ₹${inv.amount} due in 2 days` });
             else if (daysLeft === 1) notifs.push({ id: inv.id, type: 'critical', msg: `Invoice ₹${inv.amount} due TOMORROW` });
             else if (daysLeft <= 0) notifs.push({ id: inv.id, type: 'urgent', msg: `Invoice ₹${inv.amount} is DUE TODAY!` });
          }
        });
        setNotifications(notifs);
      } catch (e) {
        console.error(e);
      }
    };
    fetchNotifs();

    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  
  return (
    <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-10">
      <h2 className="text-xl font-semibold text-slate-800 capitalize">
        {window.location.pathname.replace('/', '') || 'Dashboard'}
      </h2>
      <div className="flex items-center gap-6">
        <div className="relative" ref={notifRef}>
          <button onClick={() => setShowNotifications(!showNotifications)} className={`relative p-2 transition-colors rounded-full ${showNotifications ? 'bg-primary/10 text-primary' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}>
            <Bell size={20} />
            {notifications.length > 0 && <span className="absolute top-1 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>}
          </button>
          
          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 bg-white rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] border border-slate-100 overflow-hidden z-50">
              <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                <span className="font-bold text-slate-700">Notifications</span>
                {notifications.length > 0 && <span className="text-xs bg-red-100 text-red-600 font-bold px-2 py-0.5 rounded-full">{notifications.length}</span>}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-500">You're all caught up!</div>
                ) : (
                  notifications.map((n, i) => (
                    <div key={i} className="px-4 py-3 border-b border-slate-50 hover:bg-slate-50 transition-colors flex gap-3 text-sm">
                      <AlertTriangle size={18} className={n.type === 'warning' ? 'text-amber-500' : 'text-red-500'} />
                      <span className="text-slate-700 font-medium">{n.msg}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-indigo-500 flex items-center justify-center text-white font-bold text-lg shadow-sm">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-medium text-slate-700">{user?.name}</p>
            <p className="text-xs text-slate-400">{user?.phone}</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export const Layout = () => {
  const { isAuthenticated } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex min-h-screen bg-light">
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
