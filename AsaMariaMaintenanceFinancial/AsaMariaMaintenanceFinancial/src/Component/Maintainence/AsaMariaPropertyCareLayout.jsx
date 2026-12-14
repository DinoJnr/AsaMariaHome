import React, { useState, useRef, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Wrench, 
  UserCheck, 
  CheckCircle2, 
  Mail, 
  ShieldCheck, 
  X, 
  Menu, 
  ChevronDown, 
  LogOut, 
  BadgeCheck
} from 'lucide-react';

export function AsaMariaPropertyCareLayout({ user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Unified logout handler: Clears all local storage auth keys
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

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navigation = [
    { name: 'Dashboard Overview', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Maintenance Updates', path: '/maintenance-updates', icon: Wrench, badge: 2 },
    { name: 'Assign Service Agent', path: '/assign', icon: UserCheck, badge: 1 },
    { name: 'Confirmed Assignments', path: '/confirmed', icon: CheckCircle2 },
    { name: 'Contact Inquiries', path: '/contacts', icon: Mail, badge: 1 },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      
      {/* TOP HEADER NAVBAR */}
      <header className="h-16 bg-slate-900/90 border-b border-slate-800 backdrop-blur-md sticky top-0 z-30 px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
            className="lg:hidden p-2 text-slate-400 hover:text-white rounded-xl bg-slate-800/50 border border-slate-700 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-black text-xs shadow-md shadow-amber-500/5">
              AM
            </div>
            <div>
              <span className="text-sm font-black tracking-widest text-white uppercase block leading-none">
                ASAMARIA
              </span>
              <span className="text-[10px] font-mono text-amber-400 font-semibold tracking-tight uppercase block mt-0.5">
                Property Care & Maintenance Desk
              </span>
            </div>
          </Link>
        </div>

        {/* RIGHT SIDE HEADER ACTIONS */}
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-800/80 border border-slate-700 text-xs text-slate-300">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-mono text-[11px] text-slate-400">Caution Escrow:</span>
            <span className="font-bold text-white">Active Rental Vault</span>
          </div>

          <div className="relative border-l border-slate-800 pl-4" ref={dropdownRef}>
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center gap-3 p-1.5 rounded-2xl hover:bg-slate-800/80 transition-all border border-transparent hover:border-slate-700 group focus:outline-none cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold text-xs group-hover:scale-105 transition-transform">
                {user?.name ? user.name.slice(0, 2).toUpperCase() : 'AM'}
              </div>

              <div className="text-left hidden sm:block">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors">
                    {user?.name || 'AsaMaria Desk Admin'}
                  </p>
                  <BadgeCheck className="w-3.5 h-3.5 text-amber-400" />
                </div>
                <p className="text-[10px] font-mono text-slate-400">
                  {user?.role || 'Property Manager'}
                </p>
              </div>

              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                profileDropdownOpen ? 'rotate-180 text-amber-400' : ''
              }`} />
            </button>

            {/* Profile Dropdown Menu */}
            {profileDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl z-50 overflow-hidden divide-y divide-slate-800">
                <div className="p-4 bg-slate-950/60">
                  <p className="text-xs font-bold text-white mb-0.5">
                    {user?.name || 'AsaMaria Property Desk'}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {user?.email || 'admin@asamaria.com'}
                  </p>
                </div>

                <div className="p-2">
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 transition-all text-left cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out of Console</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER LAYOUT */}
      <div className="flex flex-1 relative">
        <aside className={`
          fixed lg:static inset-y-16 left-0 z-20 w-64 bg-slate-900/60 border-r border-slate-800 
          transform ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 
          transition-transform duration-200 ease-in-out flex flex-col justify-between p-4
        `}>
          <div className="space-y-6">
            <div className="px-3 pt-2">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                Property Care Pipeline
              </p>
            </div>

            <nav className="space-y-1.5">
              {navigation.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30 shadow-sm font-bold'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                      <span>{item.name}</span>
                    </div>

                    {item.badge && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] font-mono font-bold">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800/80 text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono text-emerald-400">
              <ShieldCheck className="w-3 h-3" /> Caution Escrow Active
            </div>
            <p className="text-[10px] text-slate-500">AsaMaria Property Suite v2.6</p>
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto w-full overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}