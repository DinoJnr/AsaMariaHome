import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Users,
  ShieldCheck,
  TrendingUp,
  PlusCircle,
  Calendar,
  ArrowUpRight,
  Clock,
  ExternalLink,
  BarChart3,
  Loader2,
  AlertCircle,
  Inbox,
} from 'lucide-react';
// import { AsaMariaHomeAgentSidebar } from './AsaMariaHomeAgentSidebar';
import { useAuth } from '../context/AuthContext';
import { fetchAgentDashboardApi } from '../../api/agent/agentDashboard.api';

const STAT_STYLE = {
  activeListings: { icon: Building2, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  pendingLeads: { icon: Users, color: 'text-brand-400', bg: 'bg-brand-500/10' },
  activeEscrows: { icon: ShieldCheck, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  commissionYtd: { icon: TrendingUp, color: 'text-sky-400', bg: 'bg-sky-500/10' },
};

const naira = (n) => `₦${Number(n || 0).toLocaleString()}`;
const compactNaira = (n) => {
  const v = Number(n || 0);
  if (v >= 1e9) return `₦${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `₦${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `₦${(v / 1e3).toFixed(0)}K`;
  return `₦${v}`;
};
const priceLabel = (p) => {
  const suffix = p.listingType === 'Rent' ? '/yr' : p.listingType === 'Shortlet' ? '/night' : '';
  return `${naira(p.price)}${suffix}`;
};

export function AsaMariaAgentDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetchAgentDashboardApi();
        if (active) setData(res.data);
      } catch (err) {
        if (active) setError(err?.response?.data?.message || err.message || 'Could not load dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const trend = data?.earningsTrend || [];
  const trendMax = Math.max(...trend.map((m) => m.total), 0);
  const trendTotal = trend.reduce((t, m) => t + m.total, 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row font-sans">

      {/* AGENT SIDEBAR NAVIGATION */}
      {/* <AsaMariaHomeAgentSidebar /> */}

      {/* MAIN DASHBOARD CONTENT AREA */}
      <main className="flex-1 p-4 lg:p-8 pt-20 lg:pt-8 max-w-7xl mx-auto w-full space-y-8">

        {/* HEADER & TOP ACTIONS */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
              Welcome back, {user?.name?.split(' ')[0] || 'Agent'}! 👋
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Here is what is happening with your property listings, leads, and escrow deals today.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/agent/properties/new')}
            className="py-2.5 px-4 bg-brand-500 hover:bg-brand-400 text-white font-semibold rounded-xl text-xs sm:text-sm shadow-lg shadow-brand-500/20 transition-all flex items-center justify-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Listing</span>
          </button>
        </div>

        {loading && (
          <div className="flex flex-col items-center justify-center min-h-[300px] space-y-3">
            <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
            <p className="text-xs text-slate-400 font-mono">Loading your dashboard...</p>
          </div>
        )}

        {!loading && error && (
          <div className="p-6 bg-slate-900/60 border border-rose-500/30 rounded-2xl flex items-center gap-3 text-sm text-rose-300">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!loading && data && (
          <>
            {/* METRICS & STATS GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {data.stats.map((stat) => {
                const style = STAT_STYLE[stat.key] || STAT_STYLE.activeListings;
                const Icon = style.icon;
                return (
                  <div
                    key={stat.key}
                    className="p-5 bg-slate-900/60 border border-slate-800/80 rounded-2xl flex flex-col justify-between hover:border-slate-700/80 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-400">{stat.name}</span>
                      <div className={`p-2 rounded-xl ${style.bg} ${style.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="mt-4">
                      <span className="text-2xl font-bold text-slate-100 tracking-tight">
                        {stat.isMoney ? naira(stat.value) : stat.value}
                      </span>
                      <p className="text-[11px] text-slate-400 mt-1 font-medium">{stat.note}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* MAIN DASHBOARD CONTENT GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

              {/* LEFT 2 COLUMNS */}
              <div className="lg:col-span-2 space-y-6">

                {/* EARNINGS CHART */}
                <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-emerald-400" />
                      <div>
                        <h2 className="text-base font-bold text-slate-100">Commission Earnings</h2>
                        <p className="text-xs text-slate-400">Your net share over the last 6 months</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/agent/finances')}
                      className="text-xs text-brand-400 hover:text-brand-300 font-medium flex items-center gap-1 transition-colors"
                    >
                      <span>Wallet</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {trendTotal > 0 ? (
                    <div className="flex items-end gap-2 sm:gap-4">
                      {trend.map((m) => {
                        const pct = trendMax > 0 ? Math.max((m.total / trendMax) * 100, m.total > 0 ? 4 : 0) : 0;
                        return (
                          <div key={m.label} className="flex-1 flex flex-col items-center gap-2 min-w-0">
                            <span className="text-[10px] font-mono text-slate-400 h-3 truncate">
                              {m.total > 0 ? compactNaira(m.total) : ''}
                            </span>
                            <div className="w-full h-32 flex items-end">
                              <div
                                title={naira(m.total)}
                                className="w-full rounded-t-lg bg-gradient-to-t from-emerald-700/70 to-emerald-400 transition-all"
                                style={{ height: `${pct}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-mono text-slate-500 uppercase">{m.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-10 text-center space-y-1">
                      <p className="text-sm font-semibold text-slate-300">No earnings yet</p>
                      <p className="text-xs text-slate-500">Your commission shows here as soon as a buyer pays for one of your listings.</p>
                    </div>
                  )}
                </div>

                {/* ACTIVE LISTINGS OVERVIEW */}
                <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-100">Featured & Active Listings</h2>
                      <p className="text-xs text-slate-400">Track performance across your property portfolio</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/agent/properties')}
                      className="text-xs text-brand-400 hover:text-brand-300 font-medium flex items-center gap-1 transition-colors"
                    >
                      <span>View All</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {data.recentProperties.length === 0 ? (
                    <div className="py-10 text-center space-y-3">
                      <Inbox className="w-8 h-8 text-slate-600 mx-auto" />
                      <p className="text-sm text-slate-400">You have no listings yet.</p>
                      <button
                        type="button"
                        onClick={() => navigate('/agent/properties/new')}
                        className="px-4 py-2 bg-brand-500 hover:bg-brand-400 text-white rounded-xl text-xs font-semibold transition-all"
                      >
                        Create your first listing
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {data.recentProperties.map((prop) => (
                        <div
                          key={prop.id}
                          className="p-3.5 bg-slate-900/80 border border-slate-800/60 hover:border-slate-700/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-800 shrink-0 bg-gradient-to-br from-slate-800 to-slate-900">
                              {prop.image && (
                                <img src={prop.image} alt={prop.title} className="absolute inset-0 w-full h-full object-cover" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-sm font-semibold text-slate-200 truncate">{prop.title}</h3>
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-semibold ${
                                  prop.status === 'Active'
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                }`}>
                                  {prop.status}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 mt-0.5 truncate">{prop.location}</p>
                              <p className="text-xs font-bold text-brand-400 mt-1">{priceLabel(prop)}</p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-6 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/60">
                            <div className="text-left sm:text-right">
                              <p className="text-xs font-medium text-slate-300">{prop.views} Views</p>
                              <p className="text-[11px] text-slate-500">{prop.inquiries} Leads</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => navigate(`/agent/properties/edit/${prop.id}`)}
                              className="p-2 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-700/80 rounded-lg transition-colors"
                              aria-label="Manage listing"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT 1 COLUMN: SCHEDULE */}
              <div className="space-y-6">
                <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-amber-400" />
                      <h2 className="text-base font-bold text-slate-100">Schedule & Activities</h2>
                    </div>
                    <span className="text-[11px] font-mono bg-slate-800 text-slate-400 px-2 py-0.5 rounded-md">
                      {data.pendingActivityCount} Pending
                    </span>
                  </div>

                  {data.upcomingActivities.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">No pending inspections or inquiries.</p>
                  ) : (
                    <div className="space-y-3">
                      {data.upcomingActivities.map((act) => (
                        <div key={act.id} className="p-3.5 bg-slate-900/80 border border-slate-800/60 rounded-xl space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-200 truncate">{act.client}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-md font-medium shrink-0 ${
                              act.status === 'Confirmed'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : act.status === 'Action Required'
                                ? 'bg-rose-500/10 text-rose-400'
                                : 'bg-amber-500/10 text-amber-400'
                            }`}>
                              {act.status}
                            </span>
                          </div>

                          <p className="text-xs text-slate-400 truncate">
                            {act.type} • <span className="text-slate-300">{act.property}</span>
                          </p>

                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1 font-mono">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{act.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => navigate('/agent/schedule')}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700/80 text-slate-300 rounded-xl text-xs font-medium transition-all text-center"
                  >
                    View Complete Inspection Schedule
                  </button>
                </div>
              </div>

            </div>
          </>
        )}
      </main>
    </div>
  );
}