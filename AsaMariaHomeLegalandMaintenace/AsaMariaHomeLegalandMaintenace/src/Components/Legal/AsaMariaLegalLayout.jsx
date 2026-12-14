import React, { useState, useRef, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { 
  Scale, 
  FileText, 
  ShieldCheck, 
  Search, 
  Bell, 
  LogOut, 
  Menu, 
  X, 
  ChevronRight, 
  Wallet, 
  User, 
  Settings, 
  ChevronDown, 
  Building2,
  Briefcase,
  ClipboardList
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';
import { getLegalProfileApi } from '../../api/legal/legalProfile.api';
import { getLegalPayoutOverviewApi, getDirectiveInboxApi } from '../../api/legal/Assignlegalapi';

export function AsaMariaLegalLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const profileRef = useRef(null);

  // Dynamic Header Wallet & Directive State
  const [availableBalance, setAvailableBalance] = useState('₦0.00');
  const [pendingAssignments, setPendingAssignments] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // 1. Fetch Legal Profile
        const profileRes = await getLegalProfileApi();
        if (active && profileRes.data?.profile?.avatarUrl) {
          setAvatarUrl(profileRes.data.profile.avatarUrl);
        }

        // 2. Fetch Real-time Available Escrow Balance
        const payoutRes = await getLegalPayoutOverviewApi();
        if (active && payoutRes.data?.data?.metrics?.availableForWithdrawal) {
          setAvailableBalance(payoutRes.data.data.metrics.availableForWithdrawal);
        }

        // 3. Fetch Pending Directives Count
        const inboxRes = await getDirectiveInboxApi();
        if (active && Array.isArray(inboxRes.data?.directives)) {
          setPendingAssignments(inboxRes.data.directives.length);
        }
      } catch (e) {
        // Silently fallback on initial mount if unauthenticated
      }
    })();
    return () => { active = false; };
  }, [location.pathname]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('legal_token');
    localStorage.removeItem('legal_user');
    localStorage.removeItem('asamaria_partner_auth_token');
    localStorage.removeItem('asamariahome_token');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    if (logout) logout();
    navigate('/partner/login');
  };

  const navItems = [
    { label: 'Platform Operations', path: '/legal/dashboard', icon: Scale },
    { label: 'Assigned Directives', path: '/legal/assigned-jobs', icon: Briefcase, badge: pendingAssignments },
    { label: 'Title Searches', path: '/legal/title-searches', icon: Search },
    { label: 'Deed Studio & Mailer', path: '/legal/deeds', icon: FileText },
    { label: 'Escrow & Payouts', path: '/legal/wallet', icon: Wallet },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col">
      <header className="h-16 border-b border-slate-800/80 bg-slate-900/80 backdrop-blur-xl sticky top-0 z-40 px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/legal/dashboard" className="flex items-center gap-3">
            <AsaMariaLogo className="h-8 w-auto" />
            <span className="hidden sm:inline-flex text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Company Legal Network
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            to="/legal/assigned-jobs"
            className="relative flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-emerald-500/40 transition-all group"
          >
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors">
              <ClipboardList className="w-3.5 h-3.5" />
            </div>
            <span className="hidden sm:inline text-xs font-semibold text-slate-200">
              Assigned Jobs
            </span>
            {pendingAssignments > 0 && (
              <span className="flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-bold">
                {pendingAssignments}
              </span>
            )}
          </Link>

          {/* REAL DYNAMIC AVAILABLE BALANCE DISPLAY */}
          <Link 
            to="/legal/wallet" 
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-emerald-500/40 transition-all group"
          >
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors">
              <Wallet className="w-3.5 h-3.5" />
            </div>
            <div className="text-left">
              <p className="text-[10px] text-slate-400 font-medium">Available Balance</p>
              <p className="text-xs font-bold font-mono text-emerald-400">{availableBalance}</p>
            </div>
          </Link>

          <Link
            to="/legal/assigned-jobs"
            className="relative p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
            title="New assignment notifications"
          >
            <Bell className="w-4 h-4" />
            {pendingAssignments > 0 && (
              <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full bg-emerald-500 text-slate-950 text-[9px] font-bold border-2 border-slate-900">
                {pendingAssignments}
              </span>
            )}
          </Link>

          <div className="h-6 w-[1px] bg-slate-800 hidden sm:block" />

          {/* USER PROFILE DROPDOWN */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-slate-800/60 border border-transparent hover:border-slate-800 transition-all cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl overflow-hidden bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center font-bold text-xs text-white shadow-md">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Legal Avatar" className="w-full h-full object-cover" />
                ) : (
                  user?.name ? user.name.charAt(0) : 'A'
                )}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold text-white leading-tight">
                  {user?.name || 'Legal Practitioner'}
                </p>
                <p className="text-[10px] text-emerald-400 font-mono">
                  {user?.details?.firmCode || 'Assigned Counsel'}
                </p>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} />
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl shadow-black/80 p-3 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="p-2 border-b border-slate-800 mb-2">
                  <p className="text-xs font-bold text-white">{user?.name || 'Legal Law Practice'}</p>
                  <p className="text-[10px] text-slate-400">{user?.email || 'legal@domain.com'}</p>
                  <div className="inline-flex items-center gap-1 mt-2 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono">
                    <ShieldCheck className="w-3 h-3" />
                    <span>Verified Company Partner</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <button
                    onClick={() => { setIsProfileOpen(false); navigate('/legal/profile'); }}
                    className="w-full flex items-center justify-between p-2 rounded-xl text-xs text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors text-left"
                  >
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-400" />
                      <span>Firm Identity & SCN</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  </button>

                  <button
                    onClick={() => { setIsProfileOpen(false); navigate('/legal/settings'); }}
                    className="w-full flex items-center justify-between p-2 rounded-xl text-xs text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors text-left"
                  >
                    <div className="flex items-center gap-2">
                      <Settings className="w-4 h-4 text-slate-400" />
                      <span>Account Settings</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  </button>
                </div>

                <div className="border-t border-slate-800 mt-2 pt-2">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 p-2 rounded-xl text-xs text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1 relative overflow-hidden">
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-30 w-64 bg-slate-900/90 border-r border-slate-800/80 backdrop-blur-xl transform transition-transform duration-200 ease-in-out lg:translate-x-0 ${
            isSidebarOpen ? 'translate-x-0 top-16' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="p-4 flex flex-col justify-between h-full">
            <div className="space-y-1">
              <p className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                Platform Operations
              </p>
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsSidebarOpen(false)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-emerald-600/20 to-teal-500/10 text-emerald-400 border border-emerald-500/30'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.badge > 0 && (
                        <span className="flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-bold">
                          {item.badge}
                        </span>
                      )}
                      {isActive && <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />}
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs space-y-1">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Operating Jurisdiction</span>
                <Building2 className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <p className="text-xs font-bold text-white">Lagos State Registry Zone</p>
              <p className="text-[10px] text-slate-500">Auto-routed platform directive</p>
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}