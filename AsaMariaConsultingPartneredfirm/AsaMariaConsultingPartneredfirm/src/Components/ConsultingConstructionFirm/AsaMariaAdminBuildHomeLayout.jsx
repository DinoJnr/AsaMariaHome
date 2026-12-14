import React, { useState, useMemo } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { 
  LayoutDashboard,
  ClipboardList, 
  FileCheck, 
  Briefcase,
  HardHat,
  Wallet,
  Building2,
  Award,
  Settings,
  LogOut, 
  ShieldCheck, 
  Bell, 
  Search, 
  Menu, 
  X
} from 'lucide-react';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';

export function AsaMariaAdminBuildHomeLayout({ user, onLogout }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  // Fallback directly to localStorage so user details survive page reloads
  const activeUser = useMemo(() => {
    if (user && (user.name || user.companyName || user.email)) return user;
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [user]);

  const displayName =
    activeUser?.companyName ||
    activeUser?.name ||
    activeUser?.fullName ||
    activeUser?.contactPerson ||
    'Partner Contractor';

  const displayEmail =
    activeUser?.email ||
    activeUser?.companyEmail ||
    'partner@asamaria.com';

  const displayRole = activeUser?.role || 'Partner Contractor';

  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const handleLogout = () => {
    localStorage.removeItem('asamaria_partner_auth_token');
    localStorage.removeItem('superbase_token');
    localStorage.removeItem('asamariahome_token');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('supabase_user');

    if (onLogout) {
      onLogout();
    }
    navigate('/auth');
  };

  const navClass = ({ isActive }) =>
    `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
      isActive
        ? 'bg-brand-600 text-white shadow-md'
        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <div className="h-screen w-screen bg-slate-100 flex text-slate-800 overflow-hidden font-sans">
      
      {/* MOBILE OVERLAY */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-30 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* SIDEBAR NAVIGATION */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-slate-900 text-white flex flex-col h-full transition-transform duration-300 ${
        isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>
        
        {/* LOGO HEADER */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <AsaMariaLogo className="w-9 h-9" />
            <div>
              <span className="text-xs font-extrabold tracking-wider text-white">ASAMARIA</span>
              <span className="block text-[9px] font-mono text-brand-400 uppercase font-bold">
                BuildHome Partner
              </span>
            </div>
          </div>
          <button onClick={() => setIsMobileMenuOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* SCROLLABLE SIDEBAR BODY */}
        <div className="p-4 flex-1 overflow-y-auto min-h-0 space-y-6">
          
          {/* LOGGED IN USER BADGE */}
          <Link
            to="/profile-bio"
            onClick={() => setIsMobileMenuOpen(false)}
            className="p-3 rounded-2xl bg-slate-800 hover:bg-slate-800/80 border border-slate-700/80 flex items-center gap-3 transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white font-black text-xs shrink-0">
              {initials || <ShieldCheck className="w-4 h-4" />}
            </div>
            <div className="truncate">
              <p className="text-xs font-bold text-white truncate">{displayName}</p>
              <p className="text-[10px] text-slate-400 truncate">{displayEmail}</p>
            </div>
          </Link>

          {/* WORKFLOW LINKS */}
          <nav className="space-y-1">
            <span className="text-[9px] font-mono font-bold uppercase text-slate-500 px-3 block mb-1">
              Project Pipeline
            </span>

            <NavLink to="/dashboard" onClick={() => setIsMobileMenuOpen(false)} className={navClass}>
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard & Financials</span>
            </NavLink>

            <NavLink to="/consulting-requests" onClick={() => setIsMobileMenuOpen(false)} className={navClass}>
              <ClipboardList className="w-4 h-4" />
              <span>Consulting Requests</span>
            </NavLink>

            <NavLink to="/quotation-pipeline" onClick={() => setIsMobileMenuOpen(false)} className={navClass}>
              <FileCheck className="w-4 h-4" />
              <span>Quotation Pipeline</span>
            </NavLink>

            <NavLink to="/awarded-projects" onClick={() => setIsMobileMenuOpen(false)} className={navClass}>
              <Briefcase className="w-4 h-4" />
              <span>Awarded Projects</span>
            </NavLink>

            <NavLink to="/active-projects" onClick={() => setIsMobileMenuOpen(false)} className={navClass}>
              <HardHat className="w-4 h-4" />
              <span>Active Construction</span>
            </NavLink>
          </nav>

          {/* FINANCE & FIRM COMPLIANCE */}
          <nav className="space-y-1">
            <span className="text-[9px] font-mono font-bold uppercase text-slate-500 px-3 block mb-1">
              Settlement & Compliance
            </span>

            <NavLink to="/partner-wallets" onClick={() => setIsMobileMenuOpen(false)} className={navClass}>
              <Wallet className="w-4 h-4" />
              <span>Settlement Ledger</span>
            </NavLink>

            <NavLink to="/profile-bio" onClick={() => setIsMobileMenuOpen(false)} className={navClass}>
              <Building2 className="w-4 h-4" />
              <span>Company Profile & Bio</span>
            </NavLink>

            <NavLink to="/licenses-cac" onClick={() => setIsMobileMenuOpen(false)} className={navClass}>
              <Award className="w-4 h-4" />
              <span>Licenses & CAC</span>
            </NavLink>

            <NavLink to="/settings" onClick={() => setIsMobileMenuOpen(false)} className={navClass}>
              <Settings className="w-4 h-4" />
              <span>Bank & Payout Settings</span>
            </NavLink>
          </nav>
        </div>

        {/* LOGOUT BUTTON */}
        <div className="p-4 border-t border-slate-800 shrink-0 bg-slate-900">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT WRAPPER */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        
        {/* TOP NAVBAR */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between shrink-0 shadow-xs z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative hidden sm:block w-64">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search ticket # or client name..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:ring-2 focus:ring-brand-600 outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 relative">
              <Bell className="w-4 h-4" />
              <span className="w-2 h-2 rounded-full bg-brand-600 absolute top-1.5 right-1.5" />
            </button>

            {/* SIGNED-IN FIRM PILL IN TOP NAVBAR */}
            <Link
              to="/profile-bio"
              className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-brand-600 text-white text-[11px] font-black flex items-center justify-center">
                {initials}
              </div>
              <div className="hidden md:block text-left leading-tight">
                <p className="text-xs font-bold text-slate-900 max-w-[160px] truncate">
                  {displayName}
                </p>
                <p className="text-[10px] font-mono text-brand-600 font-semibold">
                  {displayRole}
                </p>
              </div>
            </Link>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="p-4 sm:p-8 flex-1 overflow-y-auto">
          <Outlet context={{ user: activeUser }} />
        </main>

      </div>
    </div>
  );
}