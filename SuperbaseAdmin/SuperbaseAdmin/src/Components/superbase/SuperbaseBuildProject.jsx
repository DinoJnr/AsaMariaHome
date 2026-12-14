import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Search,
  Calendar,
  MapPin,
  User,
  HardHat,
  Eye,
  X,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { getSuperbaseBuildProjectsApi } from '../../api/superbaseApi/superBaseHub.api';

const SCOPE_LABELS = {
  fresh_build: 'Fresh Ground-Up Build',
  structural_completion: 'Structural Completion',
  land_and_build: 'Land Acquisition & Build',
};

const TIER_LABELS = {
  base: 'Base (Essential Tier)',
  medium: 'Medium (Standard Executive)',
  exclusive: 'Exclusive (Ultra Deluxe)',
};

export function SuperbaseBuildProject() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewDetailModal, setViewDetailModal] = useState(null);

  const loadProjects = async () => {
    try {
      setLoading(true);
      setPageError('');
      const res = await getSuperbaseBuildProjectsApi();
      setProjects(res.data?.projects || []);
    } catch (err) {
      setPageError(err?.response?.data?.message || 'Could not load build projects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(Number(amount) || 0);

  const getStatusGroup = (status) => {
    if (status === 'Pending') return 'UNASSIGNED';
    if (['Partner Assigned & In Review', 'Partner Quote Submitted', 'Quotation Ready', 'Accepted'].includes(status)) {
      return 'REVIEW';
    }
    if (status === 'Under Construction') return 'ACTIVE';
    if (status === 'Completed') return 'COMPLETED';
    if (status === 'Rejected') return 'REJECTED';
    return 'REVIEW';
  };

  const getEffectiveContractValue = (p) => {
    if (p.evaluatedBudget != null) return p.evaluatedBudget;
    const tierObj = p.tiers?.[p.selectedTier || 'medium'];
    if (tierObj?.directCost) {
      const fee = tierObj.directCost * ((p.serviceChargePercent ?? 12.5) / 100);
      return Math.round(tierObj.directCost + fee);
    }
    return p.userBudget || 0;
  };

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const group = getStatusGroup(p.status);
      const matchesStatus = statusFilter === 'ALL' || group === statusFilter;

      const firm = p.assignedPartner || p.quotingPartner;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        (p.clientName || '').toLowerCase().includes(q) ||
        (p.ticketId || '').toLowerCase().includes(q) ||
        (p.title || '').toLowerCase().includes(q) ||
        (p.propertyType || '').toLowerCase().includes(q) ||
        (p.siteAddress || p.targetLocation || '').toLowerCase().includes(q) ||
        (firm?.companyName || '').toLowerCase().includes(q);

      return matchesStatus && matchesSearch;
    });
  }, [projects, statusFilter, searchQuery]);

  if (loading) {
    return (
      <div className="py-24 flex justify-center items-center">
        <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 text-slate-100 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <HardHat className="w-4 h-4" />
            <span>AsaMaria Superbase • Read-Only Build Telemetry</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Superbase Build Project Monitor
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Display-only live view of client build requests, assigned engineering firms, escrow balances, and construction progress.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-2xl bg-slate-900 border border-slate-800 text-xs font-mono flex items-center gap-2 text-slate-300">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>Display Only • {projects.length} Projects</span>
          </div>
          <button
            onClick={loadProjects}
            className="p-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-all"
            title="Refresh Build Projects"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {pageError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
          <span>{pageError}</span>
          <button onClick={loadProjects} className="underline font-bold">
            Retry
          </button>
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-3 justify-between items-center bg-slate-900/70 p-3.5 rounded-2xl border border-slate-800">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search ticket, client, building, or firm..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto text-xs font-mono">
          {[
            { key: 'ALL', label: 'All Projects' },
            { key: 'UNASSIGNED', label: 'Intake / Unassigned' },
            { key: 'REVIEW', label: 'BOQ & Quotation' },
            { key: 'ACTIVE', label: 'Under Construction' },
            { key: 'COMPLETED', label: 'Completed' },
            { key: 'REJECTED', label: 'Rejected' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-xl border whitespace-nowrap font-bold transition-all ${
                statusFilter === tab.key
                  ? 'bg-slate-100 text-slate-950 border-white'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {tab.label} (
              {projects.filter((p) => (tab.key === 'ALL' ? true : getStatusGroup(p.status) === tab.key)).length}
              )
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filteredProjects.length === 0 ? (
          <div className="p-12 text-center bg-slate-900/40 rounded-2xl border border-slate-800 text-slate-500 text-xs font-mono">
            No build project records matching the selected filter.
          </div>
        ) : (
          filteredProjects.map((project) => {
            const firm = project.assignedPartner || project.quotingPartner;
            const group = getStatusGroup(project.status);
            const contractValue = getEffectiveContractValue(project);
            const locationText = project.siteAddress || project.targetLocation || 'Location TBD';

            return (
              <div
                key={project._id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] font-bold text-amber-400">
                      {project.ticketId}
                    </span>
                    <h3 className="font-bold text-base text-white">
                      {project.title || project.propertyType}
                    </h3>
                    <span className="text-xs text-slate-500 font-mono">
                      ({SCOPE_LABELS[project.scope] || project.scope})
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {group === 'UNASSIGNED' && (
                      <span className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold font-mono flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-400" /> {project.status}
                      </span>
                    )}
                    {group === 'REVIEW' && (
                      <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold font-mono flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> {project.status}
                      </span>
                    )}
                    {group === 'ACTIVE' && (
                      <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold font-mono flex items-center gap-1">
                        <HardHat className="w-3.5 h-3.5" /> Under Construction ({project.completionPercentage || 0}%)
                      </span>
                    )}
                    {group === 'COMPLETED' && (
                      <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 text-xs font-bold font-mono flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Construction Completed
                      </span>
                    )}
                    {group === 'REJECTED' && (
                      <span className="px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold font-mono flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> Rejected / Closed
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                  <div className="space-y-1 bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 font-mono text-[10px] uppercase">Client Profile</span>
                    <p className="font-bold text-white flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-amber-400" /> {project.clientName}
                    </p>
                    <p className="text-slate-400 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{locationText}</span>
                    </p>
                  </div>

                  <div className="space-y-1 bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 font-mono text-[10px] uppercase">Engineering Firm</span>
                    {firm ? (
                      <>
                        <p className="font-bold text-amber-300 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="truncate">{firm.companyName}</span>
                        </p>
                        <p className="text-slate-400 text-[11px]">Lead: {firm.contactPerson}</p>
                      </>
                    ) : (
                      <>
                        <p className="font-bold text-slate-400">Awaiting Assignment</p>
                        <p className="text-slate-500 text-[11px]">No firm attached yet</p>
                      </>
                    )}
                  </div>

                  <div className="space-y-1 bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 font-mono text-[10px] uppercase">Contract Tier & Budget</span>
                    <p className="font-bold text-slate-200">
                      {TIER_LABELS[project.selectedTier] || 'Standard Tier'}
                    </p>
                    <p className="font-mono font-extrabold text-amber-400 text-sm">
                      {formatCurrency(contractValue)}
                    </p>
                  </div>

                  <div className="space-y-1 bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                    <span className="text-slate-500 font-mono text-[10px] uppercase">Escrow Funding</span>
                    <p className={`font-bold ${project.fundedAmount > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {project.fundedAmount > 0
                        ? `${formatCurrency(project.fundedAmount)} Locked`
                        : '₦0 Funded'}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      Phase: {project.currentPhase || 'Awaiting Partner Assignment'}
                    </p>
                  </div>
                </div>

                {group === 'ACTIVE' && (
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 space-y-1.5">
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="text-slate-400">Site Execution Progress:</span>
                      <span className="text-amber-400 font-bold">{project.completionPercentage || 0}%</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-amber-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${project.completionPercentage || 0}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800/80 text-xs">
                  <button
                    onClick={() => setViewDetailModal(project)}
                    className="text-amber-400 hover:text-amber-300 font-bold text-xs flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Full Ecosystem Profile
                  </button>

                  <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Logged: {project.createdAt ? new Date(project.createdAt).toLocaleDateString() : '—'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {viewDetailModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setViewDetailModal(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setViewDetailModal(null)}
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white rounded-full bg-slate-950 border border-slate-800"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <span className="text-amber-400 font-mono text-xs font-bold uppercase">
                {viewDetailModal.ticketId} • Ecosystem Details
              </span>
              <h2 className="text-xl font-bold text-white mt-1">
                {viewDetailModal.title || viewDetailModal.propertyType}
              </h2>
              <p className="text-xs text-slate-400">
                {viewDetailModal.siteAddress || viewDetailModal.targetLocation || 'Location TBD'}
              </p>
            </div>

            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
              <h4 className="text-xs font-mono font-bold uppercase text-amber-400 flex items-center gap-1.5">
                <User className="w-4 h-4" /> Client Contact Information
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500">Full Name:</span>
                  <p className="font-bold text-white">{viewDetailModal.clientName}</p>
                </div>
                <div>
                  <span className="text-slate-500">Email Address:</span>
                  <p className="font-bold text-slate-200">{viewDetailModal.clientEmail}</p>
                </div>
                <div>
                  <span className="text-slate-500">Phone Contact:</span>
                  <p className="font-bold text-slate-200">{viewDetailModal.clientPhone || '—'}</p>
                </div>
                <div>
                  <span className="text-slate-500">Submitted On:</span>
                  <p className="font-bold text-slate-200">
                    {viewDetailModal.createdAt
                      ? new Date(viewDetailModal.createdAt).toLocaleDateString()
                      : '—'}
                  </p>
                </div>
              </div>
            </div>

            {(() => {
              const modalFirm = viewDetailModal.assignedPartner || viewDetailModal.quotingPartner;
              return (
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                  <h4 className="text-xs font-mono font-bold uppercase text-amber-400 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4" /> Consulting Engineering Firm
                  </h4>
                  {modalFirm ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-500">Firm Name:</span>
                        <p className="font-bold text-white">{modalFirm.companyName}</p>
                      </div>
                      <div>
                        <span className="text-slate-500">Lead Engineer:</span>
                        <p className="font-bold text-slate-200">{modalFirm.contactPerson}</p>
                      </div>
                      <div>
                        <span className="text-slate-500">Firm Email:</span>
                        <p className="font-bold text-slate-200">{modalFirm.email}</p>
                      </div>
                      <div>
                        <span className="text-slate-500">Firm Contact:</span>
                        <p className="font-bold text-slate-200">{modalFirm.phone}</p>
                      </div>
                      <div className="sm:col-span-2">
                        <span className="text-slate-500">Registration Number:</span>
                        <p className="font-bold text-amber-300">{modalFirm.regNumber}</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">
                      No engineering firm assigned yet.
                    </p>
                  )}
                </div>
              );
            })()}

            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs">
              <h4 className="font-mono font-bold uppercase text-amber-400">Financials & Timeline</h4>
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-400">Status:</span>
                <span className="font-bold text-white">{viewDetailModal.status}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-400">BOQ Selection Tier:</span>
                <span className="font-bold text-white">
                  {TIER_LABELS[viewDetailModal.selectedTier] || 'Standard Tier'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-400">Contract Valuation:</span>
                <span className="font-mono font-bold text-amber-400">
                  {formatCurrency(getEffectiveContractValue(viewDetailModal))}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-400">Escrow Locked:</span>
                <span className="font-mono font-bold text-emerald-400">
                  {formatCurrency(viewDetailModal.fundedAmount)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Timeline / Mobilization:</span>
                <span className="font-bold text-slate-200">
                  {viewDetailModal.mobilizationDate || viewDetailModal.timeline || 'TBD'}
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewDetailModal(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 text-white font-bold text-xs hover:bg-slate-700 transition-all"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}