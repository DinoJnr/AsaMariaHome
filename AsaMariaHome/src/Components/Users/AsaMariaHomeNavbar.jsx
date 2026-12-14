import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { 
  Home, CalendarDays, Briefcase, Wallet, Ticket, Bell, ShieldCheck, 
  LogOut, ChevronRight, Menu, X, Search, Landmark, Heart, Building, 
  Info, BookOpen, PhoneCall, User as UserIcon, ChevronDown, HardHat,
  LogIn, UserPlus
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';
import { BASE_URL } from '../../api/config';

// Helper function to format avatar URLs cleanly using BASE_URL
const getAvatarUrl = (avatarPath) => {
  if (!avatarPath) return null;
  if (avatarPath.startsWith('http') || avatarPath.startsWith('data:')) {
    return avatarPath;
  }
  return `${BASE_URL}${avatarPath.startsWith('/') ? '' : '/'}${avatarPath}`;
};

export function AsaMariaHomeSidebarNavbar({ children }) {
  const { isAuthenticated, user, logout, switchRole } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setIsMobileOpen(false);
    setIsProfileMenuOpen(false);
    navigate('/');
  };

  const topNavLinks = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'Blogs', path: '/#blogs', targetId: 'blogs', icon: BookOpen },
    { label: 'About Us', path: '/about-us', icon: Info },
    { label: 'Contact', path: '/#contact', targetId: 'contact', icon: PhoneCall },
  ];

  const marketplaceCategories = [
    { label: 'Explore All', path: '/listings/all', icon: Search },
    { label: 'Residential', path: '/listings/residential', icon: Home },
    { label: 'Commercial', path: '/listings/commercial', icon: Briefcase },
    { label: 'Land & Plots', path: '/listings/land', icon: Landmark },
    { label: 'Short-Lets', path: '/listings/short-lets', icon: CalendarDays },
    { label: 'Build Dream Home', path: '/listings/build', icon: HardHat, highlight: true },
  ];

  const scrollToSection = (targetId) => {
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleNavClick = (e, link) => {
    if (link.targetId) {
      if (location.pathname === '/') {
        e.preventDefault();
        scrollToSection(link.targetId);
        window.history.pushState(null, '', `/#${link.targetId}`);
      }
    }
    setIsMobileOpen(false);
  };

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '');
      setTimeout(() => scrollToSection(targetId), 100);
    }
  }, [location]);

  const isActive = (path) => {
    if (path.includes('#')) {
      const [basePath, hash] = path.split('#');
      return location.pathname === basePath && location.hash === `#${hash}`;
    }
    return location.pathname === path || (path !== '/' && location.pathname.startsWith(`${path}`));
  };

  const avatarUrl = getAvatarUrl(user?.avatar);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      
      {/* STICKY TOP NAVBAR */}
      <header className="sticky top-0 z-50 h-16 bg-white border-b border-slate-200/80 px-4 lg:px-6 flex items-center justify-between shadow-xs">
        
        {/* LEFT: LOGO */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className="md:hidden p-2 text-slate-600 hover:text-brand-600 focus:outline-none cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {isMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          
          <Link to="/" className="flex items-center gap-2">
            <AsaMariaLogo size="small" />
          </Link>
        </div>

        {/* MIDDLE: PRIMARY LINKS */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-100/70 p-1 rounded-2xl border border-slate-200/60">
          {topNavLinks.map((link) => {
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={(e) => handleNavClick(e, link)}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  active 
                    ? 'bg-white text-brand-600 shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* RIGHT: WALLET, NOTIFICATIONS, FAVORITES & REDESIGNED AUTH BUTTONS */}
        <div className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <>
              {/* ESCROW WALLET PILL */}
              <Link 
                to="/wallet" 
                className="flex items-center gap-2 px-3 py-1.5 bg-brand-50 hover:bg-brand-100/80 text-brand-700 border border-brand-200 rounded-xl transition-all shadow-2xs"
              >
                <Wallet className="w-4 h-4 text-brand-600" />
                <span className="text-xs font-mono font-extrabold">
                  ₦{user?.walletBalance?.toLocaleString() || '0'}
                </span>
              </Link>

              {/* FAVORITES */}
              <Link 
                to="/favorites" 
                className="relative p-2 rounded-xl text-slate-600 hover:text-rose-600 hover:bg-slate-100 transition-colors"
                title="Saved Favorites"
              >
                <Heart className="w-5 h-5" />
                {user?.favoritesCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
                )}
              </Link>

              {/* NOTIFICATIONS */}
              <Link 
                to="/notifications" 
                className="relative p-2 rounded-xl text-slate-600 hover:text-brand-600 hover:bg-slate-100 transition-colors"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-600 ring-2 ring-white" />
              </Link>

              {/* PROFILE DROPDOWN */}
              <div className="relative ml-1">
                <button
                  onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                  className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-brand-600 text-white font-black text-xs flex items-center justify-center shadow-xs overflow-hidden">
                    {avatarUrl ? (
                      <img 
                        src={avatarUrl} 
                        alt={user?.name || 'Profile'} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      user?.name?.charAt(0) || 'U'
                    )}
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                </button>

                {/* PROFILE DROPDOWN MENU */}
                {isProfileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-50 space-y-1">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-900 truncate">{user?.name}</p>
                      <p className="text-[10px] text-brand-600 font-mono capitalize">{user?.role} Account</p>
                    </div>

                    <Link 
                      to="/profile" 
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <UserIcon className="w-4 h-4 text-slate-400" />
                      <span>My Profile</span>
                    </Link>

                    <Link 
                      to="/my-bookings" 
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <Building className="w-4 h-4 text-slate-400" />
                        <span>Active Rentals</span>
                      </div>
                      {user?.activeRentalsCount > 0 && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-brand-50 text-brand-700 rounded-md">
                          {user?.activeRentalsCount}
                        </span>
                      )}
                    </Link>

                    <Link 
                      to="/my-activities" 
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <Ticket className="w-4 h-4 text-slate-400" />
                        <span>Activities</span>
                      </div>
                      {user?.activePassesCount > 0 && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-brand-50 text-brand-700 rounded-md">
                          {user?.activePassesCount}
                        </span>
                      )}
                    </Link>

                    <div className="border-t border-slate-100 my-1"></div>

                    <button
                      onClick={() => {
                        switchRole(user?.role === 'AGENT' ? 'USER' : 'AGENT');
                        setIsProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-brand-700 hover:bg-brand-50 transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-brand-600" />
                      <span>Switch to {user?.role === 'AGENT' ? 'User Mode' : 'Agent Mode'}</span>
                    </button>

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* REDESIGNED ICON-DRIVEN LOGIN & SIGNUP PILL CONTROL */
            <div className="flex items-center p-1 bg-slate-100/80 rounded-2xl border border-slate-200/80 shadow-2xs gap-1">
              <Link 
                to="/login" 
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold text-slate-700 hover:text-brand-600 rounded-xl hover:bg-white transition-all cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-slate-500 hover:text-brand-600" />
                <span>Log In</span>
              </Link>
              <Link 
                to="/signup" 
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-white" />
                <span>Sign Up</span>
              </Link>
            </div>
          )}
        </div>

      </header>

      {/* BODY CONTAINER */}
      <div className="flex-1 flex min-w-0">
        
        {/* SIDEBAR */}
        <aside 
          className={`hidden md:flex flex-col fixed top-16 left-0 h-[calc(100vh-4rem)] bg-white border-r border-slate-200/80 z-30 transition-all duration-300 shadow-2xs ${
            isCollapsed ? 'w-20' : 'w-64'
          }`}
        >
          <div className="p-3 border-b border-slate-100 flex items-center justify-between">
            {!isCollapsed && (
              <span className="text-[10px] font-mono tracking-wider text-slate-400 uppercase font-bold px-2">
                Marketplace
              </span>
            )}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors mx-auto cursor-pointer"
            >
              <ChevronRight className={`w-4 h-4 transition-transform duration-300 ${isCollapsed ? '' : 'rotate-180'}`} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {marketplaceCategories.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    active 
                      ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20' 
                      : 'text-slate-600 hover:text-brand-600 hover:bg-brand-50/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-500'}`} />
                  {!isCollapsed && (
                    <span className="truncate flex-1 flex items-center justify-between">
                      {item.label}
                      {item.highlight && <span className="w-2 h-2 rounded-full bg-brand-600 animate-pulse" />}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </aside>

        {/* MOBILE DRAWER */}
        {isMobileOpen && (
          <div 
            className="md:hidden fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40"
            onClick={() => setIsMobileOpen(false)}
          />
        )}

        <div 
          className={`md:hidden fixed top-16 left-0 bottom-0 w-4/5 max-w-xs bg-white border-r border-slate-200 z-50 flex flex-col transition-transform duration-300 ease-in-out ${
            isMobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            <div>
              <p className="text-[10px] font-mono tracking-wider text-slate-400 uppercase mb-2 font-bold">Navigation</p>
              <ul className="space-y-1">
                {topNavLinks.map((link) => {
                  const Icon = link.icon;
                  const active = isActive(link.path);
                  return (
                    <li key={link.path}>
                      <Link
                        to={link.path}
                        onClick={(e) => handleNavClick(e, link)}
                        className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold ${
                          active ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-brand-600" />
                        <span>{link.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <p className="text-[10px] font-mono tracking-wider text-slate-400 uppercase mb-2 font-bold">Marketplace</p>
              <ul className="space-y-1">
                {marketplaceCategories.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.path);
                  return (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        onClick={() => setIsMobileOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium ${
                          active ? 'bg-brand-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* MOBILE DRAWER AUTH FOOTER */}
          <div className="p-4 border-t border-slate-200 bg-slate-50">
            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-bold bg-rose-50 text-rose-600 rounded-xl border border-rose-200 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            ) : (
              <div className="flex gap-2">
                <Link 
                  to="/login" 
                  onClick={() => setIsMobileOpen(false)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold text-slate-700 border border-slate-200 bg-white rounded-xl cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-slate-500" />
                  <span>Log In</span>
                </Link>
                <Link 
                  to="/signup" 
                  onClick={() => setIsMobileOpen(false)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold text-white bg-brand-600 rounded-xl cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 text-white" />
                  <span>Sign Up</span>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* MAIN VIEWPORT */}
        <main 
          className={`flex-1 min-w-0 transition-all duration-300 ${
            isCollapsed ? 'md:ml-20' : 'md:ml-64'
          }`}
        >
          <div className="w-full p-4 sm:p-6 lg:p-8">
            {children || <Outlet />}
          </div>
        </main>

      </div>
    </div>
  );
}