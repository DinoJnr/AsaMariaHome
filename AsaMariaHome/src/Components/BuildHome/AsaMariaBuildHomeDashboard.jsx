import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Plus,
  HardHat,
  FileText,
  Activity,
  MapPin,
  Calendar,
  BadgeCheck,
  Phone,
  Mail,
  Wallet,
  Building2,
  Clock,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { PDFQuoteViewer } from './PDFQuoteViewer';
import { MilestoneTracker } from './MilestoneTracker';

const STATUS_BADGE = {
  Pending: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  'Partner Assigned & In Review': 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  'Quotation Ready': 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  Accepted: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  'Under Construction': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  Completed: 'bg-teal-500/15 text-teal-400 border-teal-500/30',
  Rejected: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
};

export function AsaMariaBuildHomeDashboard({
  projects = [],
  loading = false,
  walletBalance = 0,
  selectedProjectId,
  onSelectProject,
  onBookNewProject,
  onBackToLanding,
  onSelectTier,
  onQuoteDecision,
  onFundEscrow,
}) {
  const [activeTab, setActiveTab] = useState('quote'); // 'quote' | 'milestones'

  const activeProject =
    projects.find((p) => p.id === selectedProjectId || p.mongoId === selectedProjectId) ||
    projects[0] ||
    null;

  useEffect(() => {
    if (activeProject?.status === 'Under Construction' || activeProject?.status === 'Completed') {
      setActiveTab('milestones');
    } else {
      setActiveTab('quote');
    }
  }, [activeProject?.id, activeProject?.status]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto bg-slate-900 border border-slate-800 rounded-3xl p-16 text-center text-slate-300 flex items-center justify-center gap-2 text-xs font-mono">
        <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
        <span>Loading your BuildHome projects & wallet escrow ledger...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* TOP NAVIGATION & WALLET BAR */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToLanding}
            className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-colors"
            title="Back to BuildHome Overview"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400">
              Client BuildHome Portal
            </span>
            <h1 className="text-lg sm:text-xl font-extrabold text-white">
              Managed Construction & Escrow Dashboard
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* LIVE WALLET BALANCE PILL */}
          <div className="px-4 py-2 rounded-2xl bg-slate-950 border border-slate-800 flex items-center gap-2.5">
            <Wallet className="w-4 h-4 text-emerald-400" />
            <div className="text-xs font-mono">
              <span className="text-slate-400 block text-[10px]">AsaMaria Wallet Balance</span>
              <span className="font-bold text-emerald-400">
                ₦{Number(walletBalance || 0).toLocaleString()}
              </span>
            </div>
          </div>

          <button
            onClick={onBookNewProject}
            className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> New Construction Brief
          </button>
        </div>
      </div>

      {/* EMPTY STATE */}
      {!activeProject ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-14 text-center text-white space-y-4">
          <Building2 className="w-12 h-12 text-amber-400 mx-auto" />
          <h2 className="text-lg font-bold">No Construction Briefs Yet</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Submit your first construction specification to receive a 3-tier BOQ from our COREN-certified partners and fund milestones securely from your wallet.
          </p>
          <button
            onClick={onBookNewProject}
            className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Start Your Construction Brief
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT SIDEBAR: PROJECT TICKETS & PARTNER INFO */}
          <div className="lg:col-span-4 space-y-5">
            {/* PROJECT SELECTOR LIST */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 text-white space-y-3">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                Your Project Tickets ({projects.length})
              </span>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {projects.map((proj) => {
                  const isCurrent = proj.id === activeProject.id;
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => onSelectProject(proj.id)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all space-y-1.5 ${
                        isCurrent
                          ? 'bg-slate-950 border-amber-500 ring-1 ring-amber-500/30'
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono font-bold text-amber-400">
                          {proj.id}
                        </span>
                        <span
                          className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                            STATUS_BADGE[proj.status] || STATUS_BADGE.Pending
                          }`}
                        >
                          {proj.status}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-white truncate">{proj.title}</p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                        {proj.siteAddress || proj.targetLocation || 'Location on file'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ASSIGNED PARTNER CARD */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 text-white space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <HardHat className="w-3.5 h-3.5 text-amber-400" /> Engineering & Build Partner
                </span>
                {activeProject.assignedPartner && (
                  <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                    <BadgeCheck className="w-3.5 h-3.5" /> Verified
                  </span>
                )}
              </div>

              {activeProject.assignedPartner ? (
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                  <p className="font-extrabold text-white text-sm">
                    {activeProject.assignedPartner.firmName}
                  </p>
                  <p className="text-slate-300">
                    Lead: <strong>{activeProject.assignedPartner.leadEngineer}</strong>
                  </p>
                  <p className="text-[11px] font-mono text-amber-400">
                    Reg: {activeProject.assignedPartner.corenNumber}
                  </p>
                  <div className="pt-2 border-t border-slate-800 space-y-1 text-[11px] text-slate-300">
                    {activeProject.assignedPartner.phone && (
                      <p className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {activeProject.assignedPartner.phone}
                      </p>
                    )}
                    {activeProject.assignedPartner.email && (
                      <p className="flex items-center gap-1.5 truncate">
                        <Mail className="w-3 h-3 text-slate-400" />
                        {activeProject.assignedPartner.email}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-400 space-y-1">
                  <p className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" /> Awaiting Partner Assignment
                  </p>
                  <p className="text-[11px]">
                    AsaMaria Admin is reviewing your brief and routing it to a certified partner firm.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT MAIN WORKSPACE */}
          <div className="lg:col-span-8 space-y-5">
            {/* PROJECT OVERVIEW HEADER + TABS */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-white space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-amber-400">
                      {activeProject.id}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                        STATUS_BADGE[activeProject.status] || STATUS_BADGE.Pending
                      }`}
                    >
                      {activeProject.status}
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold text-white mt-1">
                    {activeProject.title}
                  </h2>
                  <p className="text-xs text-slate-400 flex items-center gap-3 mt-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-amber-400" />
                      {activeProject.siteAddress || activeProject.targetLocation}
                    </span>
                    {activeProject.createdAt && (
                      <span className="flex items-center gap-1 font-mono">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        {activeProject.createdAt}
                      </span>
                    )}
                  </p>
                </div>

                {/* SUB-TABS */}
                <div className="flex bg-slate-950 p-1 rounded-2xl border border-slate-800 self-start sm:self-auto">
                  <button
                    onClick={() => setActiveTab('quote')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                      activeTab === 'quote'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>3-Tier BOQ & Escrow</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('milestones')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                      activeTab === 'milestones'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>Milestones & Site Feed</span>
                  </button>
                </div>
              </div>

              {/* STATUS NOTICE BANNER */}
              {activeProject.status === 'Accepted' && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    Package approved! Deposit your initial escrow tranche directly from your AsaMaria Wallet below to mobilize your construction partner.
                  </span>
                </div>
              )}
            </div>

            {/* ACTIVE TAB CONTENT */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-white">
              {activeTab === 'quote' ? (
                <PDFQuoteViewer
                  project={activeProject}
                  walletBalance={walletBalance}
                  onSelectTier={(tierKey) => onSelectTier(activeProject.id, tierKey)}
                  onQuoteDecision={(decision, tierKey) =>
                    onQuoteDecision(activeProject.id, decision, tierKey)
                  }
                  onFundEscrow={(amount) => onFundEscrow(activeProject.id, amount)}
                />
              ) : (
                <MilestoneTracker project={activeProject} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}