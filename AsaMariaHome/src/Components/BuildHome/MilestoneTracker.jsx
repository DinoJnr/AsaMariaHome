import React from 'react';
import { 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  Lock, 
  TrendingUp, 
  Paperclip, 
  FileText,
  Mail
} from 'lucide-react';

export function MilestoneTracker({ project }) {
  const milestones = [
    { id: 1, title: 'Phase 1: Foundation & Substructure', status: 'completed', cost: '₦13,500,000', releaseDate: 'Oct 12, 2026' },
    { id: 2, title: 'Phase 2: Superstructure & Decking', status: 'in_progress', cost: '₦15,500,000', releaseDate: 'Pending Sign-off' },
    { id: 3, title: 'Phase 3: Roofing & Blockwork Masonry', status: 'locked', cost: '₦10,000,000', releaseDate: 'Locked' },
    { id: 4, title: 'Phase 4: MEP & High-End Finishing', status: 'locked', cost: '₦13,000,000', releaseDate: 'Locked' },
  ];

  const completion = project?.completionPercentage ?? 35;
  const siteUpdates = project?.siteUpdates || [];

  return (
    <div className="space-y-6">
      {/* OVERALL PROGRESS HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h3 className="text-lg font-bold text-white">Live Construction & Milestone Tracker</h3>
          <p className="text-xs text-slate-300">
            Track COREN-verified milestone sign-offs, site reports, and escrow disbursements for #{project?.id}.
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 text-xs font-mono font-bold border border-emerald-500/30 self-start sm:self-auto">
          <ShieldCheck className="w-4 h-4" /> Escrow Protected
        </div>
      </div>

      {/* PROGRESS BAR */}
      <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2">
        <div className="flex justify-between items-center text-xs font-mono">
          <span className="text-slate-300">Current Phase: <strong className="text-white">{project?.currentPhase || 'Foundation & Substructure'}</strong></span>
          <span className="text-amber-400 font-bold">{completion}% Complete</span>
        </div>
        <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
          <div 
            className="bg-gradient-to-r from-amber-500 to-emerald-400 h-full rounded-full transition-all duration-500"
            style={{ width: `${completion}%` }}
          />
        </div>
      </div>

      {/* ESCROW MILESTONES */}
      <div className="space-y-3">
        <h4 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold">
          Escrow Tranche Milestones
        </h4>
        {milestones.map((m) => (
          <div key={m.id} className="p-4 rounded-2xl border border-slate-800 bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {m.status === 'completed' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />}
              {m.status === 'in_progress' && <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 animate-pulse" />}
              {m.status === 'locked' && <Lock className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />}
              <div>
                <h4 className="text-sm font-bold text-white">{m.title}</h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  Allocation: <strong className="font-mono text-amber-400">{m.cost}</strong> • Status: <span className="capitalize font-mono font-semibold text-slate-200">{m.status.replace(/_/g, ' ')}</span>
                </p>
              </div>
            </div>

            <span className="text-[11px] font-mono text-slate-400">{m.releaseDate}</span>
          </div>
        ))}
      </div>

      {/* PARTNER SITE PROGRESS REPORTS FEED (MIRRORS AsaMariaActiveConstruction) */}
      <div className="space-y-3 pt-2">
        <h4 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold flex items-center gap-1.5">
          <Mail className="w-3.5 h-3.5 text-amber-400" /> Verified Site Progress Updates ({siteUpdates.length})
        </h4>

        {siteUpdates.length > 0 ? (
          <div className="space-y-3">
            {siteUpdates.map((upd) => (
              <div key={upd.id} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div>
                    <div className="flex items-center gap-2 text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 font-bold">{upd.id}</span>
                      <span className="text-slate-400">{upd.date}</span>
                    </div>
                    <h5 className="text-sm font-bold text-white mt-1">{upd.subject}</h5>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-emerald-400 text-[11px] font-mono font-bold flex items-center gap-1 self-start sm:self-auto">
                    <TrendingUp className="w-3 h-3" /> +{upd.progressIncrease}% Progress
                  </span>
                </div>

                <p className="text-xs text-slate-200 leading-relaxed">{upd.message}</p>

                {upd.attachments?.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {upd.attachments.map((file, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-300">
                        <FileText className="w-3 h-3 text-amber-400" /> {file}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 text-center rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-400">
            Site progress reports will appear here as soon as your assigned partner begins execution.
          </div>
        )}
      </div>
    </div>
  );
}