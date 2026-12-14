import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Wallet, 
  ShieldCheck, 
  FileCheck, 
  CheckSquare, 
  ArrowUpRight, 
  FileText, 
  Search, 
  ExternalLink,
  ChevronRight,
  Download,
  Filter,
  Sparkles,
  Loader2
} from 'lucide-react';
import { getLegalDashboardOverviewApi } from '../../api/legal/Assignlegalapi';

export function AsaMariaLegalDashboardPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [metrics, setMetrics] = useState({
    earnedLegalFees: '₦ 0.00',
    escrowUnderSupervision: '₦ 0.00',
    pendingSignOffs: 0,
    completedCasesCount: 0,
  });

  const [briefs, setBriefs] = useState([]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setPageError('');
      const res = await getLegalDashboardOverviewApi();
      const data = res.data?.data || res.data;

      if (data) {
        setMetrics(data.metrics || metrics);
        setBriefs(data.briefs || []);
      }
    } catch (err) {
      setPageError(err?.response?.data?.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Dynamic status & search filtering
  const filteredBriefs = briefs.filter((b) => {
    const matchesSearch = 
      (b.id || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.property || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.client || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.type || '').toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (filter === 'PENDING') {
      return b.status === 'PENDING_ACCEPTANCE' || b.status === 'IN_PROGRESS';
    }
    if (filter === 'CLEARED') {
      return b.status === 'COMPLETED';
    }
    return true;
  });

  if (loading) {
    return (
      <div className="py-24 flex justify-center items-center">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto font-sans text-slate-100 pb-12">
      
      {/* HERO HEADER SECTION */}
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900/95 to-slate-950 border border-slate-800/80 shadow-2xl backdrop-blur-xl">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-64 h-64 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Conveyancing Portal Active</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">Legal Operations Dashboard</h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Verify state title registries, draft automated deeds, and grant legal execution clearances for active conveyancing escrows.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => navigate('/legal/assigned-jobs')}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs tracking-wide transition-all shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 flex items-center gap-2.5 transform active:scale-95"
            >
              <FileText className="w-4 h-4 stroke-[2.5]" />
              <span>Assigned Directives Queue</span>
            </button>
          </div>
        </div>
      </div>

      {pageError && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center justify-between">
          <span>{pageError}</span>
          <button onClick={fetchDashboardData} className="underline font-semibold">Retry</button>
        </div>
      )}

      {/* METRICS CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* EARNED FEES */}
        <div className="group relative p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-emerald-500/40 transition-all duration-300 shadow-lg backdrop-blur-md overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-bl-full group-hover:bg-emerald-500/10 transition-colors" />
          <div className="flex items-center justify-between text-slate-400 mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Earned Legal Fees</span>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black font-mono text-white tracking-tight">{metrics.earnedLegalFees}</p>
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 mt-3 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Cleared for distribution</span>
          </div>
        </div>

        {/* ESCROW VAULT */}
        <div className="group relative p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-teal-500/40 transition-all duration-300 shadow-lg backdrop-blur-md overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/5 rounded-bl-full group-hover:bg-teal-500/10 transition-colors" />
          <div className="flex items-center justify-between text-slate-400 mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Escrow Under Supervision</span>
            <div className="p-2.5 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black font-mono text-white tracking-tight">{metrics.escrowUnderSupervision}</p>
          <p className="text-[11px] text-slate-400 mt-3">Protected in smart escrow vault</p>
        </div>

        {/* PENDING SIGN-OFFS */}
        <div className="group relative p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-amber-500/40 transition-all duration-300 shadow-lg backdrop-blur-md overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-bl-full group-hover:bg-amber-500/10 transition-colors" />
          <div className="flex items-center justify-between text-slate-400 mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Deeds Pending Approval</span>
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <FileCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-white tracking-tight">{metrics.pendingSignOffs} <span className="text-xs font-normal text-slate-400">Briefs</span></p>
          <p className="text-[11px] text-amber-400/90 mt-3 font-medium">Requires partner review</p>
        </div>

        {/* COMPLETED BRIEFS */}
        <div className="group relative p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-emerald-500/40 transition-all duration-300 shadow-lg backdrop-blur-md overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-bl-full group-hover:bg-emerald-500/10 transition-colors" />
          <div className="flex items-center justify-between text-slate-400 mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Verified Conveyances</span>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-white tracking-tight">{metrics.completedCasesCount} <span className="text-xs font-normal text-slate-400">Completed</span></p>
          <p className="text-[11px] text-slate-400 mt-3">100% statutory court compliance</p>
        </div>

      </div>

      {/* QUICK WORKFLOW TOOLS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        <div 
          onClick={() => navigate('/legal/title-searches')}
          className="p-6 rounded-2xl bg-gradient-to-b from-slate-900/80 to-slate-900/30 border border-slate-800 hover:border-emerald-500/40 transition-all group cursor-pointer"
        >
          <div className="flex items-center gap-3.5 mb-3">
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 group-hover:scale-105 transition-transform">
              <Search className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-white">Registry Title Search</h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Direct real-time query interface to Lagos State Lands Bureau, Abuja Geographic Systems, and regional registries.
          </p>
          <button className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors inline-flex items-center gap-1.5">
            <span>Query Registry Database</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        <div 
          onClick={() => navigate('/legal/deeds')}
          className="p-6 rounded-2xl bg-gradient-to-b from-slate-900/80 to-slate-900/30 border border-slate-800 hover:border-teal-500/40 transition-all group cursor-pointer"
        >
          <div className="flex items-center gap-3.5 mb-3">
            <div className="p-3 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20 group-hover:scale-105 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-white">Deed Studio</h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Auto-generate legal contracts including Deeds of Assignment, Contracts of Sale, and Power of Attorney standard forms.
          </p>
          <button className="text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors inline-flex items-center gap-1.5">
            <span>Generate Document Draft</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        <div 
          onClick={() => navigate('/legal/wallet')}
          className="p-6 rounded-2xl bg-gradient-to-b from-slate-900/80 to-slate-900/30 border border-slate-800 hover:border-purple-500/40 transition-all group cursor-pointer"
        >
          <div className="flex items-center gap-3.5 mb-3">
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-white">Escrow Release Sign-off</h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Cryptographically authorize final escrow fund disbursements once title searches and execution clauses clear.
          </p>
          <button className="text-xs font-semibold text-purple-400 hover:text-purple-300 transition-colors inline-flex items-center gap-1.5">
            <span>Authorize Fund Release</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

      </div>

      {/* BRIEF TABLE CONTAINER */}
      <div className="bg-slate-900/50 border border-slate-800/80 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-800/80">
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight">Conveyancing Briefs Queue</h3>
            <p className="text-xs text-slate-400 mt-0.5">Active title searches, escrow verification passes, and legal approvals</p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* SEARCH INPUT */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by ID, client, or property..."
                className="pl-9 pr-4 py-2 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 focus:outline-none w-full sm:w-64 transition-all"
              />
            </div>

            {/* FILTER BUTTONS */}
            <div className="p-1 bg-slate-950/80 rounded-xl border border-slate-800 inline-flex items-center gap-1 self-start sm:self-auto">
              <button
                onClick={() => setFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filter === 'ALL' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                All Briefs
              </button>
              <button
                onClick={() => setFilter('PENDING')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filter === 'PENDING' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Pending
              </button>
              <button
                onClick={() => setFilter('CLEARED')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filter === 'CLEARED' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Cleared
              </button>
            </div>
          </div>
        </div>

        {/* TABLE DATA */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800/80 font-semibold tracking-wider uppercase text-[10px]">
                <th className="pb-3.5 pl-2">Brief ID & Subject Property</th>
                <th className="pb-3.5">Client</th>
                <th className="pb-3.5">Legal Scope</th>
                <th className="pb-3.5">Legal Fee</th>
                <th className="pb-3.5">Status</th>
                <th className="pb-3.5 pr-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50 text-slate-300">
              {filteredBriefs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    <div className="max-w-xs mx-auto text-center space-y-2">
                      <Filter className="w-8 h-8 text-slate-600 mx-auto stroke-1" />
                      <p className="text-xs text-slate-400 font-medium">No briefs found</p>
                      <p className="text-[11px] text-slate-600">Try loosening your search term or filter query.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredBriefs.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-800/20 transition-colors group">
                    <td className="py-4 pl-2">
                      <p className="font-mono text-[10px] text-slate-500">{row.id}</p>
                      <p className="font-semibold text-white text-xs mt-0.5 group-hover:text-emerald-400 transition-colors">{row.property}</p>
                    </td>
                    <td className="py-4 font-medium text-slate-300">{row.client}</td>
                    <td className="py-4 text-slate-400">{row.type}</td>
                    <td className="py-4 font-mono font-semibold text-emerald-400">{row.legalFee}</td>
                    <td className="py-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border ${row.badgeClass}`}>
                        {row.statusText}
                      </span>
                    </td>
                    <td className="py-4 pr-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button 
                          onClick={() => navigate('/legal/assigned-jobs')}
                          className="p-2 hover:bg-slate-800 rounded-xl text-emerald-400 hover:text-white transition-colors"
                          title="Open Case File"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

export default AsaMariaLegalDashboardPage;