import React, { useState, useEffect } from 'react';
import {
  Home,
  Wrench,
  UserCheck,
  Mail,
  ShieldCheck,
  ArrowUpRight,
  ChevronRight,
  MapPin,
  BadgeCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getAdminPropertyCareOverviewApi } from '../../api/maintenance/maintenance.api';

export function AsaMariaPropertyCareDashboard({ user }) {
  const [overview, setOverview] = useState({
    stats: {
      listedRentals: 0,
      pendingRequestsCount: 0,
      readyToDispatchCount: 0,
      activeDispatchedCount: 0,
      pendingInquiriesCount: 0,
    },
    tickets: [],
  });

  useEffect(() => {
    getAdminPropertyCareOverviewApi()
      .then((res) => setOverview(res))
      .catch((err) => console.error('PropertyCare dashboard fetch error:', err));
  }, []);

  const stats = [
    {
      label: 'Listed Full-Year Rentals',
      value: `${overview.stats?.listedRentals || 0} Houses`,
      subtext: '100% Caution Fee Deposited',
      icon: Home,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
    },
    {
      label: 'Pending Repair Requests',
      value: `${overview.stats?.pendingRequestsCount || 0} Requests`,
      subtext: 'Awaiting Admin Acceptance',
      icon: Wrench,
      color: 'text-rose-400',
      bg: 'bg-rose-500/10',
    },
    {
      label: 'Active Dispatched Repairs',
      value: `${overview.stats?.activeDispatchedCount || 0} Active Jobs`,
      subtext: 'Partner Specialist On-Site',
      icon: UserCheck,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
    },
    {
      label: 'Pending Inquiries',
      value: `${overview.stats?.pendingInquiriesCount || 0} Unreplied`,
      subtext: 'Requires Email Response',
      icon: Mail,
      color: 'text-purple-400',
      bg: 'bg-purple-500/10',
    },
  ];

  const recentRequests = (overview.tickets || []).filter((t) =>
    ['SUBMITTED', 'ACCEPTED_AWAITING_DISPATCH'].includes(t.status)
  );

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(val || 0);

  return (
    <div className="space-y-8 font-sans text-slate-100">
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-white">
              Welcome back, {user?.name || 'AsaMaria Property Manager'}
            </h1>
            <span className="px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-400 text-[10px] font-mono font-bold border border-amber-500/20 flex items-center gap-1">
              <BadgeCheck className="w-3 h-3" /> Property Desk
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Monitor tenant repair requests, dispatch partner field specialists, and manage caution fee service charge pools.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-950 px-4 py-2.5 rounded-2xl border border-slate-800 text-xs shrink-0">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="font-mono text-slate-400">Caution Vault Protection:</span>
          <span className="font-bold text-emerald-400">100% Active</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{stat.label}</span>
                <div className={`p-2 rounded-xl ${stat.bg}`}>
                  <Icon className={`w-4 h-4 ${stat.color}`} />
                </div>
              </div>
              <p className="text-xl font-bold text-white font-mono">{stat.value}</p>
              <span className="text-[10px] text-slate-500 font-mono block">{stat.subtext}</span>
            </div>
          );
        })}
      </div>

      <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-6 h-6 text-amber-400 shrink-0" />
          <div>
            <p className="text-xs font-bold text-amber-300">Caution Fee Escrow Maintenance Rule</p>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Service charges for repairs (light faults, plumbing leaks, compound cleaning) are issued directly against tenant caution deposits upon request acceptance.
            </p>
          </div>
        </div>
        <Link
          to="/assign"
          className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 font-mono shrink-0 self-end sm:self-auto"
        >
          Review Requests <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          to="/assign"
          className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all group flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-[10px] font-mono text-amber-400 uppercase font-bold">
              Action Required
            </span>
            <h3 className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors">
              Maintenance Requests & Agent Dispatch
            </h3>
            <p className="text-xs text-slate-400">
              Review incoming fault reports, accept them, and assign verified field specialists.
            </p>
          </div>
          <ArrowUpRight className="w-5 h-5 text-slate-500 group-hover:text-amber-400 transition-colors shrink-0 ml-3" />
        </Link>

        <Link
          to="/contacts"
          className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all group flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-[10px] font-mono text-purple-400 uppercase font-bold">
              Support Desk
            </span>
            <h3 className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors">
              Contact Inquiries & Messages
            </h3>
            <p className="text-xs text-slate-400">
              Respond directly to tenant questions regarding caution balance statements.
            </p>
          </div>
          <ArrowUpRight className="w-5 h-5 text-slate-500 group-hover:text-amber-400 transition-colors shrink-0 ml-3" />
        </Link>
      </div>

      <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
          <div>
            <h2 className="text-sm font-bold text-white">Pending Tenant Repair Requests</h2>
            <p className="text-xs text-slate-400">
              Requests requiring admin acceptance before field dispatch
            </p>
          </div>
          <Link
            to="/assign"
            className="text-xs font-bold text-amber-400 hover:underline flex items-center gap-1"
          >
            Open Dispatch Desk <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-slate-800">
          {recentRequests.length === 0 ? (
            <p className="py-6 text-center text-xs font-mono text-slate-500">
              No pending tenant repair requests right now.
            </p>
          ) : (
            recentRequests.map((req) => (
              <div
                key={req._id}
                className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-slate-500">{req.ticketId}</span>
                    <span className="text-xs font-bold text-white">{req.issueCategory}</span>
                  </div>
                  <p className="text-xs text-slate-400 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-500" /> {req.propertyAddress}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Tenant: <span className="text-slate-200 font-medium">{req.tenantName}</span> •
                    Caution Pool:{' '}
                    <span className="text-emerald-400 font-mono font-bold">
                      {formatCurrency(req.activity?.cautionFee ?? 0)}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                  <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] font-mono text-amber-400 font-bold">
                    {req.status.replace(/_/g, ' ')}
                  </span>
                  <Link
                    to="/assign"
                    className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors"
                  >
                    Process Request
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}