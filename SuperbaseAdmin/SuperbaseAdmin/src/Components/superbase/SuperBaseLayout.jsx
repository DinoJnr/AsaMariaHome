import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Building2, 
  HardHat, 
  Users, 
  UserCheck, 
  KeyRound, 
  ShieldCheck, 
  LogOut, 
  Menu, 
  X, 
  ChevronRight,
  Search,
  Bell,
  Settings,
  User,
  ShieldAlert
} from 'lucide-react';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';

export default function SuperBaseLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // HYDRATE LOGGED-IN ADMIN FROM LOCALSTORAGE
  const [currentUser] = useState(() => {
    try {
      const stored = localStorage.getItem('user') || localStorage.getItem('supabase_user');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Error reading admin user session:', e);
    }
    return {
      fullName: 'SuperBase Admin',
      name: 'SuperBase Admin',
      email: 'admin@superbiz.internal',
      role: 'SUB_ADMIN',
      profilePic: null,
    };
  });

  const isSuperAdmin = currentUser.role === 'SUPER_ADMIN';

  // HELPER TO COMPUTE INITIALS IF NO IMAGE IS PROVIDED
  const getInitials = (nameStr) => {
    const name = nameStr || currentUser.fullName || currentUser.name || 'SA';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  // SIGN OUT & CLEAR ALL LOCAL STORAGE TOKENS
  const handleLogout = () => {
    localStorage.removeItem('supabase_token');
    localStorage.removeItem('asamariahome_token');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('supabase_user');

    navigate('/superbase/login');
  };

  // Core Navigation Items
  const navItems = [
    {
      label: 'Dashboard Overview',
      path: '/superbase/dashboard',
      icon: LayoutDashboard,
      badge: null,
      superOnly: false
    },
    {
      label: 'Ecosystem Listings',
      path: '/superbase/listings',
      icon: Building2,
      badge: 'Houses, Lands, Shortlets...',
      superOnly: false
    },
    {
      label: 'Build Projects',
      path: '/superbase/build-projects',
      icon: HardHat,
      badge: 'Construction Control',
      superOnly: false
    },
    {
      label: 'End-Users Directory',
      path: '/superbase/users',
      icon: Users,
      badge: 'Clients & Tenants',
      superOnly: false
    },
    {
      label: 'Staff & Partners',
      path: '/superbase/staff-partners',
      icon: UserCheck,
      badge: 'Legal, Field, Agents',
      superOnly: false
    },
    {
      label: 'Portal Access Control',
      path: '/superbase/access-control',
      icon: KeyRound,
      badge: 'IT Security & Passwords',
      superOnly: false
    },
    {
      label: 'My Profile',
      path: '/superbase/profile',
      icon: User,
      badge: null,
      superOnly: false
    },
    {
      label: 'System Settings',
      path: '/superbase/settings',
      icon: Settings,
      badge: 'Security & Management',
      superOnly: true
    }
  ];

  // Filter navigation links according to current role
  const visibleNavItems = navItems.filter(item => !item.superOnly || isSuperAdmin);

  const adminAvatarUrl = currentUser.profilePic || currentUser.avatar || currentUser.image;

  return (
    <div className="h-screen w-screen bg-slate-950 text-slate-100 flex font-sans overflow-hidden selection:bg-amber-500 selection:text-slate-950">
      
      {/* MOBILE SIDEBAR OVERLAY */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR NAVIGATION */}
      <aside 
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-slate-900 border-r border-slate-800 flex flex-col h-full transition-transform duration-300 transform ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* LOGO HEADER (FIXED TOP) */}
        <div className="h-16 px-6 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <AsaMariaLogo size="small" />
            <div className="border-l border-slate-800 pl-3">
              <div className="font-mono font-bold text-xs text-white">
                SuperBase<span className="text-amber-500">.Admin</span>
              </div>
              <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                {isSuperAdmin ? 'Root Governance' : 'Admin Operations'}
              </div>
            </div>
          </div>
          <button 
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* NAVIGATION LINKS (SCROLLABLE MIDDLE ONLY) */}
        <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto min-h-0">
          <div className="text-[10px] font-mono text-slate-500 px-3 pb-2 uppercase tracking-wider">
            Core Modules
          </div>

          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center justify-between px-3.5 py-2 rounded-xl font-mono text-xs transition-all ${
                  isActive 
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-lg shadow-amber-500/10' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-slate-950' : 'text-amber-400'}`} />
                  <span>{item.label}</span>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 opacity-50 ${isActive ? 'text-slate-950' : ''}`} />
              </Link>
            );
          })}
        </div>

        {/* SECURITY & PROFILE BADGE (PERMANENTLY PINNED AT BOTTOM) */}
        <div className="p-3 border-t border-slate-800 space-y-2 font-mono shrink-0 bg-slate-900">
          <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <div className="flex items-center gap-2 font-bold mb-0.5">
              {isSuperAdmin ? (
                <span className="text-emerald-400 flex items-center gap-1.5 text-[11px]">
                  <ShieldCheck className="w-3.5 h-3.5" /> Root Super Admin
                </span>
              ) : (
                <span className="text-blue-400 flex items-center gap-1.5 text-[11px]">
                  <ShieldAlert className="w-3.5 h-3.5" /> Operational Admin
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-500 truncate">
              User: <span className="text-slate-300">{currentUser.email}</span>
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-xl bg-slate-800/60 hover:bg-rose-500/10 hover:text-rose-400 border border-slate-700/50 text-slate-300 font-mono text-xs font-bold transition-all flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT WRAPPER */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        
        {/* TOP BAR (FIXED TOP) */}
        <header className="h-16 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between shrink-0 z-30">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* QUICK SEARCH */}
            <div className="relative hidden sm:block w-72">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search listings, staff, IDs..."
                className="w-full pl-9 pr-4 py-1.5 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs">
            <button className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-amber-400 transition-colors relative">
              <Bell className="w-4 h-4" />
              <span className="w-2 h-2 rounded-full bg-amber-500 absolute top-1.5 right-1.5" />
            </button>

            <div className="h-8 border-r border-slate-800 mx-1" />

            {/* HEADER USER AVATAR PICTURE AND ROLE */}
            <Link to="/superbase/profile" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
              {adminAvatarUrl ? (
                <img 
                  src={adminAvatarUrl} 
                  alt={currentUser.fullName || currentUser.name}
                  className="w-8 h-8 rounded-xl object-cover border border-amber-500/40"
                />
              ) : (
                <div className={`w-8 h-8 rounded-xl font-bold flex items-center justify-center font-mono text-xs ${
                  isSuperAdmin 
                    ? 'bg-amber-500/20 border border-amber-500/40 text-amber-400' 
                    : 'bg-blue-500/20 border border-blue-500/40 text-blue-400'
                }`}>
                  {getInitials(currentUser.fullName || currentUser.name)}
                </div>
              )}

              <div className="hidden md:block text-left">
                <div className="font-bold text-white text-xs">
                  {currentUser.fullName || currentUser.name || 'Admin User'}
                </div>
                <div className="text-[10px] text-slate-500">
                  {currentUser.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Sub Admin'}
                </div>
              </div>
            </Link>
          </div>
        </header>

        {/* DYNAMIC ROUTE PAGE CONTENT (INDEPENDENT SCROLL AREA) */}
        <main className="flex-1 p-4 sm:p-8 overflow-y-auto">
          <Outlet />
        </main>

      </div>

    </div>
  );
}