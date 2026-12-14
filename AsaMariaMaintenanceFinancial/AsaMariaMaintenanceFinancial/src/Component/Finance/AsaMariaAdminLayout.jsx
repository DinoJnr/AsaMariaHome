import React, { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  UserCheck, 
  Scale, 
  HardHat, 
  Building2, 
  ShieldCheck, 
  Menu, 
  X, 
  Bell, 
  ChevronRight, 
  LogOut,
  Clock,
  RefreshCw,
  CheckCircle2,
  Hammer,
  Receipt,
  Home
} from 'lucide-react';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';

export function AdminLayout({ user, onLogout }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  const currentPath = location.pathname;

  // Unified logout handler: Clears all stored auth tokens & user objects
  const handleLogout = () => {
    localStorage.removeItem('superbase_token');
    localStorage.removeItem('asamaria_partner_auth_token');
    localStorage.removeItem('asamariahome_token');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('supabase_user');

    if (onLogout) {
      onLogout();
    } else {
      navigate('/auth');
    }
  };

  const navItems = [
    {
      label: 'Dashboard',
      path: '/finance/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'Transactions',
      path: '/financials/transactions',
      icon: Receipt,
    },
    {
      label: 'Property Rentals',
      path: '/financials/property-rentals',
      icon: Home,
    },
    {
      label: 'Agent Fee',
      path: '/financials/agent-fee',
      icon: UserCheck,
    },
    {
      label: 'Legal Fee',
      path: '/financials/legal-fee',
      icon: Scale,
    },
    {
      label: 'Fieldwork Force Fee',
      path: '/financials/fieldwork-force',
      icon: HardHat,
    },
    {
      label: 'Construction Fee',
      path: '/financials/construction-fee',
      icon: Building2,
    },
    {
      label: 'Active Construction',
      path: '/financials/active-construction',
      icon: Hammer,
    },
    {
      label: 'Caution Refund Fee',
      path: '/financials/caution-refund',
      icon: ShieldCheck,
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans antialiased">
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside 
        className={`fixed lg:static top-0 bottom-0 left-0 z-50 w-64 shrink-0 bg-slate-900 border-r border-slate-800 flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4 px-2 gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="shrink-0">
                <AsaMariaLogo className="w-8 h-8 object-contain" />
              </div>
              <div className="truncate">
                <h1 className="text-xs font-extrabold text-white tracking-wider uppercase font-mono truncate">AsaMaria</h1>
                <p className="text-[9px] font-mono text-amber-400 truncate">Payment & Settlement</p>
              </div>
            </div>

            <button 
              onClick={() => setSidebarOpen(false)} 
              className="lg:hidden text-slate-400 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1">
            <span className="text-[10px] font-mono uppercase font-bold text-slate-500 px-3 block mb-2 tracking-wider">
              Navigation & Streams
            </span>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath === item.path;

              return (
                <button
                  key={item.path}
                  onClick={() => {
                    navigate(item.path);
                    if (window.innerWidth < 1024) setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    isActive
                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30 font-bold'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-slate-800 space-y-3 bg-slate-950/40">
          <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800 space-y-1.5 text-[10px] font-mono">
            <span className="text-slate-500 uppercase font-bold block">Withdrawal Stages</span>
            <div className="flex items-center gap-1.5 text-amber-400">
              <Clock className="w-3 h-3" /> Initiated
            </div>
            <div className="flex items-center gap-1.5 text-blue-400">
              <RefreshCw className="w-3 h-3" /> In Progress (Working)
            </div>
            <div className="flex items-center gap-1.5 text-emerald-400">
              <CheckCircle2 className="w-3 h-3" /> Paid & Cleared
            </div>
          </div>

          <div className="flex items-center justify-between px-2 pt-1">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-bold text-xs shrink-0">
                {user?.name ? user.name.slice(0, 2).toUpperCase() : 'AD'}
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-white leading-none truncate max-w-[100px]">{user?.name || 'Admin Desk'}</p>
                <p className="text-[10px] font-mono text-slate-500 mt-0.5">Finance</p>
              </div>
            </div>
            
            {/* LOGOUT BUTTON */}
            <button 
              onClick={handleLogout}
              title="Log Out & Clear Session" 
              className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        <header className="h-16 border-b border-slate-800 bg-slate-900/60 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-slate-500">AsaMaria</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-700" />
              <span className="text-slate-300">Path:</span>
              <span className="text-amber-400 font-bold">{currentPath}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="relative p-2 rounded-xl bg-slate-800/80 border border-slate-700/60 text-slate-300 hover:text-white cursor-pointer">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500" />
            </button>
          </div>
        </header>

        <main className="p-6 flex-1 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}