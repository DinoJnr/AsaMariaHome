import React, { useState, useEffect, useCallback } from 'react';
import { Link, NavLink, useLocation, useNavigate, Outlet } from 'react-router-dom';
import {
  Briefcase,
  Wallet,
  FileText,
  User,
  Bell,
  Menu,
  X,
  LogOut,
  ChevronDown,
  Wrench,
  Circle,
  PlusCircle,
  PhoneCall,
} from 'lucide-react';

import { AsaMariaLogo } from '../logo/AsaMariaLogo';
import {
  getWorkerPortalOverviewApi,
  workerUpdateDutyStatusApi,
} from '../../api/maintenance/maintenance.api';

export function AsaMariaFieldworkWorkerLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [workerStatus, setWorkerStatus] = useState('Available'); // 'Available' | 'On Site' | 'Off Duty'
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const [workerProfile, setWorkerProfile] = useState({
    name: 'Field Specialist',
    initials: 'FS',
    tradeRole: 'Certified Maintenance Specialist',
    artisanId: '',
    availableBalance: 0,
    activeJobsCount: 0,
    pendingAlertsCount: 0,
    activeSiteAddress: 'No active site directive',
    activeJobTicket: null,
  });

  const location = useLocation();
  const navigate = useNavigate();

  const loadLayoutOverview = useCallback(async () => {
    try {
      const res = await getWorkerPortalOverviewApi();
      const w = res.worker || {};
      const wallet = res.wallet || {};
      const jobs = res.jobs || [];

      const activeJobs = jobs.filter(
        (j) => !['COMPLETED_AND_PAID', 'REJECTED_BY_ADMIN'].includes(j.status)
      );
      const pendingDecisionJobs = jobs.filter(
        (j) => j.status === 'DISPATCHED_PENDING_WORKER'
      );

      const fullName = w.name || 'Field Specialist';
      const initials =
        fullName
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((n) => n[0].toUpperCase())
          .join('') || 'FS';

      if (w.dutyStatus) {
        setWorkerStatus(w.dutyStatus);
      }

      setWorkerProfile({
        name: fullName,
        initials,
        tradeRole: w.serviceCategory || 'Certified Maintenance Specialist',
        artisanId: w.artisanId || `ART-${String(w._id || '').slice(-4).toUpperCase()}`,
        availableBalance: wallet.availableBalance || 0,
        activeJobsCount: activeJobs.length,
        pendingAlertsCount: pendingDecisionJobs.length,
        activeSiteAddress: activeJobs[0]?.propertyAddress || 'No active site assignment',
        activeJobTicket: activeJobs[0] || null,
      });
    } catch (err) {
      console.error('Failed to load worker layout data:', err);
    }
  }, []);

  useEffect(() => {
    loadLayoutOverview();
  }, [loadLayoutOverview, location.pathname]);

  const handleChangeDutyStatus = async (newStatus) => {
    setIsStatusDropdownOpen(false);
    if (newStatus === workerStatus) return;

    const previous = workerStatus;
    setWorkerStatus(newStatus);
    try {
      setUpdatingStatus(true);
      await workerUpdateDutyStatusApi(newStatus);
    } catch (err) {
      setWorkerStatus(previous);
      alert(err.response?.data?.message || 'Unable to update duty status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    setIsMobileMenuOpen(false);
    navigate('/partner/login', { replace: true });
  };

  const navItems = [
    { label: 'Field Dashboard', path: '/fieldwork/dashboard', icon: Briefcase },
    {
      label: 'Dispatched Jobs',
      path: '/fieldwork/jobs',
      icon: Wrench,
      badge: workerProfile.activeJobsCount > 0 ? workerProfile.activeJobsCount : null,
    },
    { label: 'Invoices & Collation', path: '/fieldwork/collation', icon: FileText },
    { label: 'Wallet & Earnings', path: '/fieldwork/wallet', icon: Wallet },
    { label: 'Artisan Profile', path: '/fieldwork/profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      {/* =========================================================================
          PART 1: TOP NAVBAR (Logo, Duty Status, Wallet, Notifications, Sign Out)
         ========================================================================= */}
      <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden p-2 text-slate-400 hover:text-white bg-slate-800 rounded-xl border border-slate-700/60"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <AsaMariaLogo size="small" />
        </div>

        <div className="flex items-center gap-3">
          {/* Duty Status Dropdown */}
          <div className="relative">
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => setIsStatusDropdownOpen(!isStatusDropdownOpen)}
              className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-semibold flex items-center gap-2 hover:border-slate-700 transition-colors disabled:opacity-60"
            >
              <Circle
                className={`w-2.5 h-2.5 fill-current ${
                  workerStatus === 'Available'
                    ? 'text-emerald-400'
                    : workerStatus === 'On Site'
                    ? 'text-amber-400'
                    : 'text-slate-500'
                }`}
              />
              <span className="text-slate-200 hidden xs:inline">{workerStatus}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {isStatusDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1 z-50 text-xs">
                <span className="px-3 py-1 text-[10px] font-mono uppercase text-slate-500 block font-bold">
                  Change Duty Status
                </span>

                <button
                  type="button"
                  onClick={() => handleChangeDutyStatus('Available')}
                  className="w-full px-3 py-2 text-left hover:bg-slate-800 flex items-center gap-2 text-emerald-400 font-medium"
                >
                  <Circle className="w-2 h-2 fill-current" />
                  <span>Available for Jobs</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleChangeDutyStatus('On Site')}
                  className="w-full px-3 py-2 text-left hover:bg-slate-800 flex items-center gap-2 text-amber-400 font-medium"
                >
                  <Circle className="w-2 h-2 fill-current" />
                  <span>On Site / Busy</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleChangeDutyStatus('Off Duty')}
                  className="w-full px-3 py-2 text-left hover:bg-slate-800 flex items-center gap-2 text-slate-400 font-medium"
                >
                  <Circle className="w-2 h-2 fill-current" />
                  <span>Off Duty</span>
                </button>
              </div>
            )}
          </div>

          {/* Live Quick Wallet Readout */}
          <Link
            to="/fieldwork/wallet"
            className="px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2 hover:bg-emerald-500/20 transition-all"
          >
            <Wallet className="w-4 h-4 text-emerald-400" />
            <div className="text-right hidden sm:block">
              <span className="text-[9px] font-mono text-slate-400 uppercase leading-none block">
                Wallet
              </span>
              <span className="text-xs font-mono font-bold text-emerald-400 leading-none">
                ₦{workerProfile.availableBalance.toLocaleString()}
              </span>
            </div>
          </Link>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsNotifOpen((prev) => !prev)}
              className="p-2 text-slate-400 hover:text-white bg-slate-950 rounded-xl border border-slate-800 relative"
            >
              <Bell className="w-4 h-4" />
              {workerProfile.pendingAlertsCount > 0 && (
                <>
                  <span className="absolute top-1 right-1 w-2 h-2 bg-amber-400 rounded-full animate-ping" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-amber-400 rounded-full" />
                </>
              )}
            </button>

            {isNotifOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-3 z-50 text-xs space-y-2">
                <span className="text-[10px] font-mono uppercase text-slate-500 font-bold block">
                  Field Dispatch Alerts
                </span>
                {workerProfile.pendingAlertsCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotifOpen(false);
                      navigate('/fieldwork/jobs');
                    }}
                    className="w-full text-left p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 hover:bg-amber-500/20"
                  >
                    You have <strong>{workerProfile.pendingAlertsCount}</strong> new work directive(s) awaiting acceptance.
                  </button>
                ) : (
                  <p className="text-slate-400 text-[11px] py-2">
                    All dispatched directives are up to date.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Visible Sign Out Button in Top Navbar */}
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className="px-3 py-2 bg-slate-950 hover:bg-rose-500/10 text-slate-300 hover:text-rose-400 border border-slate-800 hover:border-rose-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* BODY CONTAINER */}
      <div className="flex-1 flex min-w-0">
        {/* =========================================================================
            PART 2: LEFT SIDEBAR NAVIGATION
           ========================================================================= */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-slate-900 border-r border-slate-800/80 p-4 space-y-6 shrink-0">
          <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800/80 space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center font-bold font-mono text-amber-400 shrink-0 text-xs">
                {workerProfile.initials}
              </div>
              <div className="overflow-hidden">
                <h3 className="text-xs font-bold text-white truncate">{workerProfile.name}</h3>
                <p className="text-[10px] text-slate-400 truncate">{workerProfile.tradeRole}</p>
              </div>
            </div>
          </div>

          <nav className="space-y-1 flex-1">
            <span className="px-3 text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold block mb-2">
              Field Operations
            </span>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10 font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? 'text-slate-950' : 'text-slate-400 group-hover:text-amber-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>

                  {item.badge !== null && item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                        isActive
                          ? 'bg-slate-950 text-amber-400'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-slate-950 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 border border-slate-800 hover:border-rose-500/30 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </aside>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex">
            <div className="w-4/5 max-w-xs bg-slate-900 border-r border-slate-800 p-5 space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <span className="font-bold text-white text-sm">Navigation</span>
                  <button
                    type="button"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-slate-400"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.path;
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold ${
                          isActive
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-400 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon className="w-4 h-4" />
                          <span>{item.label}</span>
                        </div>
                        {item.badge !== null && item.badge !== undefined && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-950 text-amber-400">
                            {item.badge}
                          </span>
                        )}
                      </NavLink>
                    );
                  })}
                </nav>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-slate-950 text-rose-400 border border-slate-800 rounded-xl text-xs font-semibold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
            <div className="flex-1" onClick={() => setIsMobileMenuOpen(false)} />
          </div>
        )}

        {/* =========================================================================
            PART 3: MAIN DASHBOARD VIEWPORT / CONTENT AREA
           ========================================================================= */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto pb-24 lg:pb-8">
          <Outlet context={{ refreshWorkerLayout: loadLayoutOverview }} />
        </main>
      </div>

      {/* =========================================================================
          PART 4: BOTTOM FIELD STATUS & QUICK ACTION BAR (Pinned Action Bar)
         ========================================================================= */}
      <footer className="fixed bottom-0 inset-x-0 z-30 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 px-4 py-2.5 sm:px-6 flex items-center justify-between shadow-2xl">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Circle
            className={`w-2.5 h-2.5 fill-current ${
              workerProfile.activeJobTicket
                ? 'text-emerald-400 animate-pulse'
                : 'text-slate-500'
            }`}
          />
          <span className="font-mono font-bold text-white">Active Assignment:</span>
          <span className="text-slate-400 truncate max-w-[150px] sm:max-w-none">
            {workerProfile.activeSiteAddress}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/fieldwork/collation"
            state={
              workerProfile.activeJobTicket
                ? { job: workerProfile.activeJobTicket }
                : undefined
            }
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-xl text-xs transition-all flex items-center gap-1.5 shadow-lg shadow-amber-500/10"
          >
            <PlusCircle className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden xs:inline">New Collation</span>
          </Link>

          <a
            href="tel:+2348000000000"
            className="p-2 bg-slate-950 hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-800 text-xs font-mono flex items-center gap-1"
            title="Call Support Hotline"
          >
            <PhoneCall className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Admin Hotline</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
