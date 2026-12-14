import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  Layers,
  MapPin,
  UserCheck,
  AlertCircle,
  Search,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import {
  getPartnerWorkspaceProjectsApi,
  respondToAwardedProjectApi,
} from '../../api/buildConsultingApi/buildConsulting.api';

export function AsaMariaConsultingFirmAwardedProject() {
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await getPartnerWorkspaceProjectsApi();
        const all = res?.data?.projects || [];
        const awarded = all
          .filter((p) => p.assignedPartner)
          .map((p) => {
            const tierKey = p.selectedTier || 'medium';
            const feeMult = 1 + (Number(p.serviceChargePercent) || 12.5) / 100;
            const baseTotal = Math.round((Number(p.tiers?.base?.directCost) || 0) * feeMult);
            const medTotal = Math.round((Number(p.tiers?.medium?.directCost) || 0) * feeMult);
            const excTotal = Math.round((Number(p.tiers?.exclusive?.directCost) || 0) * feeMult);
            const selectedTotal =
              tierKey === 'base' ? baseTotal : tierKey === 'exclusive' ? excTotal : medTotal;

            return {
              mongoId: p._id,
              id: p.ticketId,
              title: p.title,
              clientName: p.clientName,
              location: p.siteAddress || p.targetLocation,
              consultingRequestId: p.ticketId,
              initialBudget: Number(p.userBudget) || 0,
              selectedTier: p.tiers?.[tierKey]?.label || tierKey.toUpperCase(),
              selectedTierAmount: selectedTotal,
              tierBreakdown: {
                base: baseTotal,
                medium: medTotal,
                exclusive: excTotal,
              },
              awardedDate: p.assignedDate ? new Date(p.assignedDate).toISOString().split('T')[0] : '',
              status:
                p.partnerAcceptanceStatus === 'ACCEPTED_ACTIVE'
                  ? 'ACCEPTED'
                  : p.partnerAcceptanceStatus === 'DECLINED'
                  ? 'DECLINED'
                  : 'PENDING_ACCEPTANCE',
              clientEscrowStatus:
                selectedTotal > 0
                  ? `${Math.round(((Number(p.fundedAmount) || 0) / selectedTotal) * 100)}% FUNDED`
                  : 'UNFUNDED',
              clientEscrowAmount: Number(p.fundedAmount) || 0,
            };
          });
        setProjects(awarded);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleDecision = async (mongoId, decision) => {
    try {
      await respondToAwardedProjectApi(mongoId, decision);
      setProjects((prev) =>
        prev.map((p) =>
          p.mongoId === mongoId
            ? { ...p, status: decision === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED' }
            : p
        )
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update project decision.');
    }
  };

  const filteredProjects = projects.filter((p) => {
    const matchesFilter = activeFilter === 'ALL' || p.status === activeFilter;
    const matchesSearch =
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(amount);

  if (loading) {
    return (
      <div className="p-16 text-center text-slate-400 flex items-center justify-center gap-2 text-xs font-mono">
        <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
        <span>Loading awarded construction contracts...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>AsaMaria Consulting Firm • Intermediary Panel</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Awarded Projects</h1>
          <p className="text-xs text-slate-300 mt-1">
            Review client-selected quotation tiers dispatched by AsaMaria Admin and accept projects to advance them into <span className="text-amber-400 font-semibold">Active Construction</span>.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 text-xs shrink-0">
          {['ALL', 'PENDING_ACCEPTANCE', 'ACCEPTED'].map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all ${
                activeFilter === f
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {f === 'ALL'
                ? `All (${projects.length})`
                : f === 'PENDING_ACCEPTANCE'
                ? `Pending (${projects.filter((p) => p.status === 'PENDING_ACCEPTANCE').length})`
                : `Accepted (${projects.filter((p) => p.status === 'ACCEPTED').length})`}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-between items-center bg-slate-900 p-3.5 rounded-2xl border border-slate-800 shadow-md">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by ID, Title or Client..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
          />
        </div>
        <div className="text-xs font-mono text-slate-300">
          Showing <strong className="text-amber-400">{filteredProjects.length}</strong> awarded contracts
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filteredProjects.map((project) => (
          <div
            key={project.mongoId}
            className="bg-slate-900 border border-slate-800 shadow-lg rounded-2xl p-5 hover:border-slate-700 transition-all space-y-4"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 font-mono text-[11px] font-bold text-amber-400">
                  {project.id}
                </span>
                <h3 className="font-bold text-base text-white">{project.title}</h3>
              </div>

              <div className="flex items-center gap-2">
                {project.status === 'PENDING_ACCEPTANCE' && (
                  <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" /> Action Required: Decision Pending
                  </span>
                )}
                {project.status === 'ACCEPTED' && (
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accepted & In Active Construction
                  </span>
                )}
                {project.status === 'DECLINED' && (
                  <span className="px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-1.5">
                    <XCircle className="w-3.5 h-3.5" /> Project Declined
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div className="space-y-1">
                <span className="text-slate-400 font-mono">Client Details:</span>
                <p className="font-bold text-white flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-amber-400" /> {project.clientName}
                </p>
                <p className="text-slate-300 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" /> {project.location}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-slate-400 font-mono">Client Initial Budget:</span>
                <p className="font-bold text-slate-200 font-mono">
                  {formatCurrency(project.initialBudget)}
                </p>
              </div>

              <div className="space-y-1 bg-amber-500/15 p-2.5 rounded-xl border border-amber-500/30">
                <span className="text-amber-300 font-mono font-semibold">Selected Tier Plan:</span>
                <p className="font-bold text-white">{project.selectedTier}</p>
                <p className="font-mono font-extrabold text-amber-400 text-sm">
                  {formatCurrency(project.selectedTierAmount)}
                </p>
              </div>

              <div className="space-y-1 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400 font-mono">Escrow Funding Progress:</span>
                <p className="font-bold text-emerald-400">{project.clientEscrowStatus}</p>
                <p className="font-mono text-slate-200">
                  {formatCurrency(project.clientEscrowAmount)} / {formatCurrency(project.selectedTierAmount)}
                </p>
              </div>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-2 text-xs">
              <span className="text-slate-300 font-mono text-[11px] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-400" /> Quotation Tiers:
              </span>
              <div className="flex flex-wrap gap-4 font-mono text-[11px]">
                <span>Base: {formatCurrency(project.tierBreakdown.base)}</span>
                <span>Executive: {formatCurrency(project.tierBreakdown.medium)}</span>
                <span>Exclusive: {formatCurrency(project.tierBreakdown.exclusive)}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
              <p className="text-[11px] font-mono text-slate-400">
                Awarded by AsaMaria Panel on {project.awardedDate}
              </p>

              <div className="flex items-center gap-3">
                {project.status === 'PENDING_ACCEPTANCE' && (
                  <>
                    <button
                      onClick={() => handleDecision(project.mongoId, 'DECLINE')}
                      className="px-4 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-bold hover:bg-rose-500/25 flex items-center gap-1.5"
                    >
                      <XCircle className="w-4 h-4" /> Decline
                    </button>
                    <button
                      onClick={() => handleDecision(project.mongoId, 'ACCEPT')}
                      className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 shadow-md flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Accept & Start Construction
                    </button>
                  </>
                )}

                {project.status === 'ACCEPTED' && (
                  <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 bg-emerald-500/15 px-3 py-1.5 rounded-xl border border-emerald-500/30">
                    <span>Moved to Active Construction</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {filteredProjects.length === 0 && (
          <div className="p-12 text-center bg-slate-900 rounded-2xl border border-slate-800 text-slate-300 text-xs font-mono">
            No awarded projects match your current filter.
          </div>
        )}
      </div>
    </div>
  );
}