import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wrench,
  Zap,
  ShieldCheck,
  Clock,
  MapPin,
  Wallet,
  Briefcase,
  ChevronRight,
  CheckCircle2,
  ArrowUpRight,
  TrendingUp,
  Receipt,
} from 'lucide-react';
import { getWorkerPortalOverviewApi } from '../../api/maintenance/maintenance.api';

export function AsaMariaFieldworkDashboard() {
  const navigate = useNavigate();
  const [artisanProfile, setArtisanProfile] = useState({
    licenseNumber: 'NIG-ART-2026',
    verificationStatus: 'Verified Professional',
    primaryTrade: 'Maintenance Specialist',
    secondaryTrades: [],
    completedJobsCount: 0,
    totalLifetimeRevenue: 0,
    escrowBalance: 0,
    withdrawableBalance: 0,
  });
  const [activeActivities, setActiveActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadWorkerHome = async () => {
      try {
        setLoading(true);
        const res = await getWorkerPortalOverviewApi();
        const w = res.worker || {};
        const wallet = res.wallet || {};
        const trades = w.trades || [];

        setArtisanProfile({
          licenseNumber: w.artisanId || `NIG-ART-${String(w._id || '').slice(-4).toUpperCase()}`,
          verificationStatus: 'Verified Professional',
          primaryTrade: trades[0]?.tradeName || w.serviceCategory || 'Field Maintenance Specialist',
          secondaryTrades: trades.slice(1).map((t) => t.tradeName),
          completedJobsCount: wallet.completedJobsCount || 0,
          totalLifetimeRevenue: wallet.totalEarned || 0,
          escrowBalance: wallet.pendingWorkmanship || 0,
          withdrawableBalance: wallet.availableBalance || 0,
        });

        const active = (res.jobs || [])
          .filter((j) => !['COMPLETED_AND_PAID', 'REJECTED_BY_ADMIN'].includes(j.status))
          .map((j) => ({
            id: j.jobId,
            tradeType: j.tradeKey
              ? j.tradeKey.charAt(0).toUpperCase() + j.tradeKey.slice(1)
              : 'General',
            icon: j.tradeKey === 'electrical' ? Zap : Wrench,
            title: j.issueCategory,
            property: j.propertyAddress,
            deadline: j.scheduledDate || 'Scheduled Visit',
            payout: j.netWorkmanship || j.grossWorkmanship || 0,
            urgency: j.urgency === 'URGENT' || j.urgency === 'HIGH' ? 'High Priority' : 'Scheduled',
          }));

        setActiveActivities(active);
      } catch (err) {
        console.error('Failed to load worker dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    loadWorkerHome();
  }, []);

  const handleNavigateToJob = (jobId) => {
    navigate('/fieldwork/jobs', { state: { selectedJobId: jobId } });
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] font-mono font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                {artisanProfile.verificationStatus}
              </span>
              <span className="text-xs font-mono text-slate-500">
                ID: {artisanProfile.licenseNumber}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Artisan Field Profile
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold flex items-center gap-2">
              <Wrench className="w-3.5 h-3.5 text-amber-400" />
              <span>{artisanProfile.primaryTrade}</span>
            </div>

            {artisanProfile.secondaryTrades.map((trade, idx) => (
              <div
                key={idx}
                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-xs font-semibold flex items-center gap-2"
              >
                <Zap className="w-3.5 h-3.5 text-sky-400" />
                <span>{trade}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-slate-950 border border-slate-800/80 rounded-xl space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[10px] font-mono uppercase font-bold">Jobs Delivered</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-2xl font-mono font-black text-white block">
              {artisanProfile.completedJobsCount}
            </span>
            <span className="text-[10px] text-slate-500 block">Completed & signed off</span>
          </div>

          <div className="p-4 bg-slate-950 border border-slate-800/80 rounded-xl space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[10px] font-mono uppercase font-bold">Total Earnings</span>
              <TrendingUp className="w-4 h-4 text-amber-400" />
            </div>
            <span className="text-2xl font-mono font-black text-amber-400 block">
              ₦{artisanProfile.totalLifetimeRevenue.toLocaleString()}
            </span>
            <span className="text-[10px] text-slate-500 block">Cumulative revenue</span>
          </div>

          <div className="p-4 bg-slate-950 border border-slate-800/80 rounded-xl space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[10px] font-mono uppercase font-bold">Escrow Pending</span>
              <Receipt className="w-4 h-4 text-sky-400" />
            </div>
            <span className="text-2xl font-mono font-black text-sky-400 block">
              ₦{artisanProfile.escrowBalance.toLocaleString()}
            </span>
            <span className="text-[10px] text-slate-500 block">
              Awaiting completion clearance
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold text-white">Active Site Directives</h2>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {activeActivities.length} Active Directives
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-slate-400">
            Loading dispatched directives...
          </div>
        ) : activeActivities.length === 0 ? (
          <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl text-xs font-mono text-slate-400">
            No active site directives assigned to you right now.
          </div>
        ) : (
          <div className="grid gap-4">
            {activeActivities.map((job) => {
              const IconComponent = job.icon;
              return (
                <div
                  key={job.id}
                  onClick={() => handleNavigateToJob(job.id)}
                  className="bg-slate-900 border border-slate-800 hover:border-amber-500/50 cursor-pointer transition-all rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-lg group"
                >
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-amber-400 group-hover:scale-105 transition-transform shrink-0">
                      <IconComponent className="w-6 h-6" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase">
                          {job.tradeType}
                        </span>
                        <span className="text-xs font-mono text-slate-500">{job.id}</span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-mono font-semibold ${
                            job.urgency === 'High Priority'
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {job.urgency}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-white group-hover:text-amber-400 transition-colors">
                        {job.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-400 pt-1">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-500" />
                          <span>{job.property}</span>
                        </div>
                        <div className="flex items-center gap-1 font-mono">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          <span>{job.deadline}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between lg:justify-end gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-800/80 shrink-0">
                    <div className="text-left lg:text-right">
                      <span className="text-[10px] font-mono text-slate-500 uppercase block">
                        Workmanship
                      </span>
                      <span className="text-base font-mono font-black text-emerald-400">
                        {job.payout > 0 ? `₦${job.payout.toLocaleString()}` : 'Quote Pending'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNavigateToJob(job.id);
                      }}
                      className="px-4 py-2.5 bg-slate-950 group-hover:bg-amber-500 text-slate-300 group-hover:text-slate-950 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5 border border-slate-800 group-hover:border-amber-500"
                    >
                      <span>View Directive</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Intro Wallet & Withdrawal Portal</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Available Balance:{' '}
              <span className="text-emerald-400 font-mono font-bold">
                ₦{artisanProfile.withdrawableBalance.toLocaleString()}
              </span>
              . Manage bank details and payouts in your wallet.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/fieldwork/wallet')}
          className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-xl transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/10 self-stretch sm:self-auto justify-center shrink-0"
        >
          <span>Go to Wallet</span>
          <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
}