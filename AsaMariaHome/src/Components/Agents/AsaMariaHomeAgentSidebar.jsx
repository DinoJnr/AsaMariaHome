import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation, Outlet } from 'react-router-dom';
import { 
  Home, 
  LayoutDashboard, 
  Building2, 
  Users, 
  ShieldCheck, 
  BadgeCheck, 
  Receipt, 
  CalendarCheck, 
  Settings, 
  ChevronRight, 
  LogOut, 
  BellRing,
  PlusCircle,
  Sparkles,
  Wallet,
  Menu,
  X,
  User
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';
import { fetchAgentWalletApi } from '../../api/agent/agentWalletApi';

export function AsaMariaHomeAgentSidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, switchMode } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);

  // Fetch live wallet balance for the top navbar
  useEffect(() => {
    let isMounted = true;
    const loadWalletData = async () => {
      try {
        const result = await fetchAgentWalletApi();
        if (isMounted && result?.data?.balances) {
          setWalletBalance(result.data.balances.availableBalance || 0);
        }
      } catch (err) {
        console.error('Failed to fetch navbar wallet balance:', err);
      }
    };

    loadWalletData();
    return () => {
      isMounted = false;
    };
  }, []);

  // NAVIGATION SECTIONS HELD ON SIDEBAR
  const navSections = [
    {
      title: 'Main Operations',
      items: [
        { name: 'Agent Dashboard', path: '/agent/dashboard', icon: LayoutDashboard },
        { name: 'My Properties', path: '/agent/properties', icon: Building2, badge: '8 Active' },
        { name: 'Leads & Inquiries', path: '/agent/leads', icon: Users, badge: '3 New' },
      ]
    },
    {
      title: 'Real Estate Services',
      items: [
        { name: 'Escrow & Contracts', path: '/agent/escrow', icon: ShieldCheck },
        { name: 'Visitor & Gate Passes', path: '/agent/passes', icon: BadgeCheck },
        { name: 'Commissions & Earnings', path: '/agent/finances', icon: Receipt },
        { name: 'Inspection Calendar', path: '/agent/schedule', icon: CalendarCheck },
      ]
    },
    {
      title: 'Account Settings',
      items: [
        { name: 'Agency Profile', path: '/agent/settings', icon: Settings },
      ]
    }
  ];

  const handleSwitchToHomeMode = () => {
    if (switchMode) {
      switchMode('USER');
    }
    setIsOpen(false);
    navigate('/');
  };

  const handleNavClick = (path) => {
    setIsOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    setIsOpen(false);
    if (logout) {
      logout();
    }
    navigate('/login', { replace: true });
  };

  const userPhoto = user?.profilePicture || user?.avatar || user?.image || user?.photo;

  return (
    <>
      {/* GLOBAL TOP NAVBAR (Contains Notifications, Wallet Balance, User Profile) */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80 z-40 flex items-center justify-between px-4 sm:px-6 font-sans">
        
        {/* BRAND LOGO */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 text-slate-300 hover:text-white bg-slate-900 border border-slate-800 rounded-xl transition-colors"
          >
            {isOpen ? <X className="w-5 h-5 text-amber-400" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/agent/dashboard')}>
            <AsaMariaLogo className="h-7 w-auto" />
            <span className="text-[10px] font-bold tracking-widest text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full uppercase">
              Agent
            </span>
          </div>
        </div>

        {/* TOP NAVBAR UTILITY CONTROLS */}
        <div className="flex items-center gap-2 sm:gap-4">
          
          {/* CLICKABLE WALLET BALANCE BADGE */}
          <button
            type="button"
            onClick={() => navigate('/agent/finances')}
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 hover:bg-slate-800/80 border border-slate-800 hover:border-emerald-500/40 rounded-xl text-xs font-semibold text-slate-200 transition-all cursor-pointer group"
            title="View Commissions & Earnings"
          >
            <Wallet className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
            <div className="flex flex-col text-left">
              <span className="text-[9px] text-slate-400 uppercase tracking-wider font-mono leading-none">Wallet</span>
              <span className="text-xs font-bold text-emerald-400 font-mono">
                ₦{walletBalance.toLocaleString()}
              </span>
            </div>
          </button>

          {/* NOTIFICATION BUTTON */}
          <button 
            type="button" 
            onClick={() => navigate('/notifications')}
            className="text-slate-400 hover:text-white transition-colors relative p-2 rounded-xl bg-slate-900 border border-slate-800"
            title="Notifications"
          >
            <BellRing className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
          </button>

          {/* CLICKABLE USER PROFILE AVATAR & INFO */}
          <div 
            onClick={() => navigate('/agent/settings')}
            className="flex items-center gap-2.5 pl-2 border-l border-slate-800 cursor-pointer group"
            title="Go to Agency Profile Settings"
          >
            {userPhoto ? (
              <img 
                src={userPhoto} 
                alt={user?.name || 'Agent Profile'} 
                className="w-8 h-8 rounded-xl object-cover border border-amber-500/40 group-hover:border-amber-400 transition-all shrink-0 shadow-md"
              />
            ) : (
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 flex items-center justify-center text-slate-950 font-bold text-xs shrink-0 shadow-md group-hover:scale-105 transition-transform">
                {user?.name ? user.name.charAt(0) : <User className="w-4 h-4 text-slate-950" />}
              </div>
            )}
            
            <div className="hidden sm:block text-left">
              <p className="text-xs font-bold text-slate-200 group-hover:text-amber-400 transition-colors leading-none">
                {user?.name || 'Adebayo Oluwaseun'}
              </p>
              <span className="text-[9px] text-amber-400 font-mono tracking-wide">
                Verified Agent
              </span>
            </div>
          </div>

        </div>
      </header>

      {/* MOBILE BACKDROP OVERLAY */}
      {isOpen && (
        <div 
          onClick={() => setIsOpen(false)}
          className="lg:hidden fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 transition-opacity"
        />
      )}

      {/* SIDEBAR CONTAINER */}
      <aside 
        className={`fixed top-16 left-0 h-[calc(100vh-64px)] w-72 lg:w-64 bg-slate-950 border-r border-slate-800/80 flex flex-col justify-between p-4 font-sans z-40 select-none transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="space-y-5">
          
          {/* WORKPLACE MODE CARD */}
          <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-inner">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Agent Workplace</span>
              </div>
              <span className="inline-block w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            </div>
            <p className="text-[11px] text-slate-400 mb-3 leading-tight">
              Managing listings, inspections, and active escrow accounts.
            </p>
            <button
              type="button"
              onClick={handleSwitchToHomeMode}
              className="w-full py-2 px-3 bg-slate-800 hover:bg-slate-700/80 text-slate-200 border border-slate-700/60 rounded-xl text-xs font-medium transition-all flex items-center justify-center gap-2 shadow-sm active:scale-[0.98]"
            >
              <Home className="w-3.5 h-3.5 text-amber-400" />
              <span>Switch to AsaMaria Home</span>
            </button>
          </div>

          {/* QUICK ACTION: ADD NEW PROPERTY */}
          <button
            type="button"
            onClick={() => handleNavClick('/agent/properties/new')}
            className="w-full py-2.5 px-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-bold shadow-lg shadow-amber-500/10 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add New Property</span>
          </button>

          {/* SIDEBAR NAVIGATION LINKS */}
          <nav className="space-y-4 overflow-y-auto max-h-[calc(100vh-380px)] pr-1 scrollbar-thin scrollbar-thumb-slate-800">
            {navSections.map((section, idx) => (
              <div key={idx} className="space-y-1">
                <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 font-mono">
                  {section.title}
                </p>
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={() => setIsOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                            isActive
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                          }`
                        }
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 transition-colors group-hover:text-slate-200" />
                          <span>{item.name}</span>
                        </div>

                        {item.badge ? (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-md font-mono bg-slate-800 text-slate-400 group-hover:bg-slate-700">
                            {item.badge}
                          </span>
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-slate-500" />
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* LOWER SIGN OUT DRAWER */}
        <div className="pt-3 border-t border-slate-800/80">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-900/50 hover:bg-rose-500/10 border border-slate-800/60 text-slate-400 hover:text-rose-400 transition-all text-xs font-medium cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 opacity-50" />
          </button>
        </div>

      </aside>

      {/* ACTIVE PAGE CONTENT CONTAINER */}
      <main className="pt-16 lg:pl-64 min-h-screen bg-slate-950 text-slate-100">
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </>
  );
}