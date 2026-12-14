import React, { useState, useEffect } from 'react';
import {
  Building2,
  FileText,
  ShieldCheck,
  ArrowUpRight,
  Wallet,
  Briefcase,
  ChevronRight,
  HardHat,
  BadgeCheck,
  Loader2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getPartnerWorkspaceProjectsApi } from '../../api/buildConsultingApi/buildConsulting.api';

export function AsaMariaDashboardOverview({ user }) {
  const [partnerProfile, setPartnerProfile] = useState(user || null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await getPartnerWorkspaceProjectsApi();
        if (res?.data?.partner) {
          setPartnerProfile(res.data.partner);
        }
        setProjects(res?.data?.projects || []);
      } catch (err) {
        console.error('Dashboard load error:', err);
        setErrorMsg(
          err.response?.data?.message ||
            'Unable to sync partner workspace. Please ensure your backend server is restarted.'
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const assignedBriefs = projects.filter((p) =>
    [
      'Partner Assigned & In Review',
      'Partner Quote Submitted',
      'Quotation Ready',
      'Accepted',
      'Under Construction',
    ].includes(p.status)
  );

  const awaitingQuoteCount = projects.filter(
    (p) => p.status === 'Partner Assigned & In Review'
  ).length;

  const awardedPendingCount = projects.filter(
    (p) => p.assignedPartner && p.partnerAcceptanceStatus === 'PENDING_PARTNER_ACCEPTANCE'
  ).length;

  const activeSitesCount = projects.filter(
    (p) =>
      p.assignedPartner &&
      ['Accepted', 'Under Construction'].includes(p.status)
  ).length;

  const totalEarned = projects
    .filter((p) => p.assignedPartner)
    .reduce((acc, p) => acc + (Number(p.fundedAmount) || 0) * 0.1, 0);
  const totalSettled = projects
    .filter((p) => p.assignedPartner)
    .reduce((acc, p) => acc + (Number(p.settledPartnerAmount) || 0), 0);
  const availablePayout = Math.max(0, totalEarned - totalSettled);

  const stats = [
    {
      label: 'Assigned Requests',
      value: `${assignedBriefs.length} Active (${awaitingQuoteCount} Awaiting BOQ)`,
      icon: FileText,
      color: 'text-amber-400',
      bg: 'bg-amber-500/15',
    },
    {
      label: 'Awarded Contracts',
      value: `${awardedPendingCount} Pending Review`,
      icon: Briefcase,
      color: 'text-blue-400',
      bg: 'bg-blue-500/15',
    },
    {
      label: 'Active Sites in Build',
      value: `${activeSitesCount} Underway`,
      icon: HardHat,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/15',
    },
    {
      label: 'Available Payout Balance',
      value: `₦ ${Math.round(availablePayout).toLocaleString()}`,
      icon: Wallet,
      color: 'text-indigo-400',
      bg: 'bg-indigo-500/15',
    },
  ];

  const firmDisplayName =
    partnerProfile?.companyName ||
    user?.companyName ||
    user?.name ||
    'Consulting Partner Firm';

  return (
    <div className="space-y-6 font-sans">
      {/* WELCOME BANNER */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-white">
              Welcome back, {firmDisplayName}
            </h1>
            <span className="px-2.5 py-0.5 rounded-md bg-amber-500/15 text-amber-400 text-[10px] font-mono font-bold border border-amber-500/30 flex items-center gap-1">
              <BadgeCheck className="w-3 h-3" /> Partner Contractor
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Manage incoming consulting requests, prepare 3-tier proposals, accept awarded projects, and monitor tranche payouts.
          </p>
        </div>

        <Link
          to="/profile-bio"
          className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-all flex items-center gap-2 border border-slate-700 shrink-0"
        >
          <Building2 className="w-4 h-4 text-amber-400" />
          <span>Manage Company Profile & Bio</span>
        </Link>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 font-mono">
          {errorMsg}
        </div>
      )}

      {/* METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">{stat.label}</span>
                <div className={`p-2 rounded-xl ${stat.bg}`}>
                  <Icon className={`w-4 h-4 ${stat.color}`} />
                </div>
              </div>
              <p className="text-base font-bold text-white font-mono">
                {loading ? '...' : stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* LICENSE & COMPLIANCE VERIFICATION BANNER */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-amber-500/15 text-amber-700 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-amber-950">COREN & Practicing License Active</p>
            <p className="text-[11px] font-medium text-amber-900/80">
              {partnerProfile?.regNumber
                ? `Registered Firm ID: ${partnerProfile.regNumber} — Verified by AsaMaria Intermediary Panel.`
                : 'Your COREN registration and CAC incorporation records are verified by the AsaMaria Intermediary Panel.'}
            </p>
          </div>
        </div>
        <Link
          to="/licenses-cac"
          className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1 font-mono shrink-0 self-end sm:self-auto transition-colors"
        >
          Review Credentials <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* QUICK PIPELINE SHORTCUTS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          to="/awarded-projects"
          className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 shadow-md transition-all group flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-[10px] font-mono text-amber-400 uppercase font-bold">Bridge Action Required</span>
            <h3 className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors">
              Awarded Projects Pipeline
            </h3>
            <p className="text-xs text-slate-300">Review client-selected quotation tiers and accept jobs to begin site work.</p>
          </div>
          <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-amber-400 transition-colors shrink-0 ml-3" />
        </Link>

        <Link
          to="/partner-wallets"
          className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 shadow-md transition-all group flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold">10% Consulting Cut Escrow</span>
            <h3 className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors">
              Partner Settlement Ledger
            </h3>
            <p className="text-xs text-slate-300">Initiate direct payout requests calculated on actual client deposit tranches.</p>
          </div>
          <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-amber-400 transition-colors shrink-0 ml-3" />
        </Link>
      </div>

      {/* LIVE ASSIGNED PROJECT BRIEFS TABLE */}
      <div className="rounded-3xl bg-slate-900 border border-slate-800 shadow-lg p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-sm font-bold text-white">Assigned Consulting Requests</h2>
            <p className="text-xs text-slate-300">Incoming requests assigned by AsaMaria Firm requiring 3-tier quotations</p>
          </div>
          <Link
            to="/consulting-requests"
            className="text-xs font-bold text-amber-400 hover:underline flex items-center gap-1"
          >
            View all requests <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2 font-mono">
            <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
            <span>Loading assigned briefs...</span>
          </div>
        ) : assignedBriefs.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 font-mono">
            No consulting requests assigned to {firmDisplayName} yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {assignedBriefs.map((brief) => {
              const isAwaitingQuote = brief.status === 'Partner Assigned & In Review';
              return (
                <div
                  key={brief._id}
                  className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-amber-400 font-bold">
                        {brief.ticketId}
                      </span>
                      <span className="text-xs font-bold text-white">{brief.title}</span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Client: <span className="text-white font-medium">{brief.clientName}</span> • Location:{' '}
                      <span className="text-white font-medium">
                        {brief.siteAddress || brief.targetLocation || 'Location on file'}
                      </span>{' '}
                      • Target Budget:{' '}
                      <span className="text-emerald-400 font-mono font-semibold">
                        ₦{Number(brief.userBudget || 0).toLocaleString()}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`px-2.5 py-1 rounded-full bg-slate-950 text-[10px] font-mono border ${
                        isAwaitingQuote
                          ? 'text-amber-400 border-amber-500/30'
                          : 'text-emerald-400 border-emerald-500/30'
                      }`}
                    >
                      {isAwaitingQuote ? 'Awaiting 3-Tier BOQ' : brief.status}
                    </span>
                    <Link
                      to={`/quotation-pipeline?projectId=${brief._id}`}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors"
                    >
                      {isAwaitingQuote ? 'Create 3-Tier Quote' : 'View / Update BOQ'}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}