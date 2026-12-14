import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard,
  ClipboardList, 
  FileCheck, 
  LogOut, 
  ShieldCheck, 
  Bell, 
  Search, 
  Menu, 
  X,
  Scale,
  HardHat
} from 'lucide-react';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';

export function AsaMariaAdminBuildHomeLayout({ user, onLogout }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      navigate('/auth');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex text-slate-800">
      {/* SIDEBAR NAVIGATION */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-slate-900 text-white flex flex-col justify-between p-4 transition-transform ${
        isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>
        <div className="space-y-6">
          {/* LOGO */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <AsaMariaLogo className="w-9 h-9" />
              <div>
                <span className="text-xs font-extrabold tracking-wider text-white">ASAMARIA</span>
                <span className="block text-[9px] font-mono text-brand-400 uppercase font-bold">
                  BuildHome Panel
                </span>
              </div>
            </div>
            <button onClick={() => setIsMobileMenuOpen(false)} className="lg:hidden text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* LOGGED IN USER BADGE */}
          <div className="p-3 rounded-2xl bg-slate-800 border border-slate-700/80 flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-brand-600 flex items-center justify-center text-white">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="truncate">
              <p className="text-xs font-bold text-white truncate">{user?.name || 'Admin Officer'}</p>
              <p className="text-[10px] text-slate-400 truncate">{user?.email || 'admin@buildhome.asamaria.com'}</p>
            </div>
          </div>

          {/* MAIN NAV LINKS WITH ROUTER PATHS */}
          <nav className="space-y-1">
            <span className="text-[9px] font-mono font-bold uppercase text-slate-500 px-3">Main Workflow</span>

            <NavLink
              to="/dashboard"
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) =>
                `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive ? 'bg-brand-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard & Financials</span>
            </NavLink>

            <NavLink
              to="/consulting-requests"
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) =>
                `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive ? 'bg-brand-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <ClipboardList className="w-4 h-4" />
              <span>Consulting Requests</span>
            </NavLink>

            <NavLink
              to="/quotation-pipeline"
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) =>
                `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive ? 'bg-brand-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <FileCheck className="w-4 h-4" />
              <span>Quotation Pipeline</span>
            </NavLink>

            <NavLink
              to="/assign-constructing-partners"
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) =>
                `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive ? 'bg-brand-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <HardHat className="w-4 h-4" />
              <span>Assign Constructing Partners</span>
            </NavLink>

            <NavLink
              to="/assignlegal"
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) =>
                `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive ? 'bg-brand-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Scale className="w-4 h-4" />
              <span>Assign legal</span>
            </NavLink>
          </nav>
        </div>

        {/* LOGOUT */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition-colors mt-auto"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </aside>

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOP NAVBAR */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between sticky top-0 z-30 shadow-sm">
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

            <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border bg-brand-50 text-brand-700 border-brand-200">
              BuildHome Staff Console
            </span>
          </div>
        </header>

        {/* PAGE CONTENT (ROUTER OUTLET) */}
        <main className="p-4 sm:p-8 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}