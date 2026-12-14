import React, { useEffect, useState } from 'react';
import {
  Briefcase, Search, AlertCircle, Clock, Building2, X, ThumbsUp, ThumbsDown,
  Percent, Wallet, Loader2, Inbox, FileSearch, ArrowRight, UserCheck,
} from 'lucide-react';
import { getDirectiveInboxApi, acceptDirectiveApi, rejectDirectiveApi } from '../../api/legal/Assignlegalapi';

const formatNaira = (amount) => `₦${Number(amount || 0).toLocaleString('en-NG')}`;

// Fee offer: percentage split (sales/rent) or flat (document-only / title search)
function FeeOfferSummary({ offer, compact = false }) {
  if (!offer) return null;
  if (offer.type === 'FLAT') {
    return compact ? (
      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-teal-500/10 text-teal-300 border border-teal-500/20 flex items-center gap-1">
        <Wallet className="w-2.5 h-2.5" /> Flat {formatNaira(offer.flatAmount)}
      </span>
    ) : (
      <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
        <span className="text-xs text-slate-300 flex items-center gap-2"><Wallet className="w-4 h-4 text-teal-300" /> Flat Service Fee</span>
        <span className="text-sm font-bold text-white font-mono">{formatNaira(offer.flatAmount)}</span>
      </div>
    );
  }
  if (compact) {
    return (
      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-teal-500/10 text-teal-300 border border-teal-500/20 flex items-center gap-1">
        <Percent className="w-2.5 h-2.5" /> {offer.totalPercent}% • {formatNaira(offer.firmAmount)}
      </span>
    );
  }
  return (
    <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5">
      <div className="flex justify-between"><span className="text-[10px] text-slate-500 uppercase font-bold">Property Value</span><span className="text-xs font-mono text-slate-200">{formatNaira(offer.propertyValue)}</span></div>
      <div className="flex justify-between"><span className="text-[10px] text-slate-500 uppercase font-bold">Total Legal Fee</span><span className="text-xs font-mono text-slate-200">{offer.totalPercent}%</span></div>
      <div className="h-px bg-slate-800" />
      <div className="flex justify-between"><span className="text-xs text-slate-300">Your Firm's Share ({offer.firmPercent}%)</span><span className="text-sm font-bold text-emerald-400 font-mono">{formatNaira(offer.firmAmount)}</span></div>
      <div className="flex justify-between"><span className="text-[11px] text-slate-500">AsaMaria Platform Share ({offer.platformPercent}%)</span><span className="text-[11px] text-slate-500 font-mono">{formatNaira(offer.platformAmount)}</span></div>
      <p className="text-[10px] text-slate-500">After accepting you can lower the rate in Studio if the client negotiates.</p>
    </div>
  );
}

// INBOX ONLY: new assignments waiting for accept / reject.
// Accepting removes the job from this page; it continues in Studio Mailer
// (or Title Search for registry searches).
export function AsaMariaAssignedDirectivesPage() {
  const [directives, setDirectives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState('');

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getDirectiveInboxApi();
      setDirectives(res.data || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load your assigned jobs.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const removeFromInbox = (id) => {
    setDirectives((prev) => prev.filter((d) => d._id !== id));
    setSelected((prev) => (prev?._id === id ? null : prev));
  };

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(''), 4000); };

  const handleAccept = async (d) => {
    try {
      setBusyId(d._id);
      await acceptDirectiveApi(d._id);
      removeFromInbox(d._id);
      flash(
        d.kind === 'TITLE_SEARCH'
          ? `${d.directiveId} accepted — moved to Title Search.`
          : `${d.directiveId} accepted — moved to Studio Mailer.`
      );
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not accept this job.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    try {
      setBusyId(rejectTarget._id);
      await rejectDirectiveApi(rejectTarget._id, rejectReason);
      removeFromInbox(rejectTarget._id);
      flash(`${rejectTarget.directiveId} declined and queued for reassignment.`);
      setRejectTarget(null);
      setRejectReason('');
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not decline this job.');
    } finally {
      setBusyId(null);
    }
  };

  const q = searchQuery.toLowerCase();
  const filtered = directives.filter(
    (d) =>
      (d.title || '').toLowerCase().includes(q) ||
      (d.directiveId || '').toLowerCase().includes(q) ||
      (d.clientName || '').toLowerCase().includes(q) ||
      (d.docType || '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* HEADER */}
      <div>
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-2xl font-bold text-white tracking-tight">Assigned Directives Workspace</h1>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Inbox</span>
          {directives.length > 0 && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse">
              {directives.length} Awaiting Your Response
            </span>
          )}
        </div>
        <p className="text-xs text-slate-400 mt-1">
          New jobs assigned to you land here. Accept to start — the job moves out of this page into Studio Mailer, where you attach documents and send the completion mail.
        </p>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center gap-2">
          <ArrowRight className="w-4 h-4" /> {toast}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4" /> {error}
          <button onClick={load} className="ml-auto underline font-semibold">Retry</button>
        </div>
      )}

      {/* SEARCH */}
      <div className="relative w-full md:w-96">
        <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by job, ID, client..."
          className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
        />
      </div>

      {loading ? (
        <div className="py-16 flex justify-center"><Loader2 className="w-6 h-6 text-emerald-400 animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LIST */}
          <div className="lg:col-span-7 space-y-4">
            {filtered.length === 0 && (
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-10 text-center space-y-2">
                <Inbox className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-300">Inbox is clear</p>
                <p className="text-xs text-slate-500">Accepted jobs live in Studio Mailer. New assignments show up here automatically.</p>
              </div>
            )}
            {filtered.map((d) => (
              <div
                key={d._id}
                onClick={() => setSelected(d)}
                className={`p-5 rounded-2xl border cursor-pointer space-y-3 transition-all ${
                  selected?._id === d._id ? 'bg-slate-900 border-amber-500/50 ring-1 ring-amber-500/20' : 'bg-amber-500/[0.04] border-amber-500/30 hover:border-amber-500/50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono font-bold text-slate-400">{d.directiveId}</span>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-slate-800 text-teal-300 border border-slate-700">{d.docType}</span>
                      {d.kind === 'TITLE_SEARCH' && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-teal-500/10 text-teal-300 border border-teal-500/20 flex items-center gap-1">
                          <FileSearch className="w-2.5 h-2.5" /> Title Search
                        </span>
                      )}
                      {d.priority && (
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                          d.priority === 'URGENT' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          : d.priority === 'HIGH' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}>{d.priority}</span>
                      )}
                      <FeeOfferSummary offer={d.feeOffer} compact />
                    </div>
                    <h3 className="text-sm font-bold text-white leading-snug">{d.title}</h3>
                  </div>
                </div>

                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{d.instructionNote}</p>

                <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-2"><Building2 className="w-3.5 h-3.5 text-slate-500" /><span className="text-slate-300 font-medium">{d.clientName}</span></span>
                  {d.dueDate && <span className="flex items-center gap-1 text-rose-400 font-mono"><Clock className="w-3.5 h-3.5" /> Due: {d.dueDate}</span>}
                </div>

                <div className="pt-3 border-t border-amber-500/20 flex items-center gap-2">
                  <button
                    disabled={busyId === d._id}
                    onClick={(e) => { e.stopPropagation(); handleAccept(d); }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-xs font-bold text-white shadow-md shadow-emerald-600/20"
                  >
                    {busyId === d._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ThumbsUp className="w-3.5 h-3.5" />} Accept
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setRejectTarget(d); }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-xs font-bold text-slate-300"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* DETAIL */}
          <div className="lg:col-span-5">
            {selected ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5 sticky top-24">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-emerald-400">{selected.directiveId}</span>
                    <h3 className="text-sm font-bold text-white mt-0.5">{selected.title}</h3>
                  </div>
                  <button onClick={() => setSelected(null)} className="p-1 rounded-lg text-slate-500 hover:text-white hover:bg-slate-800"><X className="w-4 h-4" /></button>
                </div>

                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block mb-1.5">Fee Offer</span>
                  <FeeOfferSummary offer={selected.feeOffer} />
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider block">Assigned Instruction</span>
                    <p className="text-slate-300 bg-slate-950/80 p-3.5 rounded-xl border border-slate-800/80 mt-1 leading-relaxed">{selected.instructionNote}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800"><span className="text-slate-500 text-[10px] block">Property</span><span className="text-slate-200 font-medium">{selected.propertyRef}</span></div>
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800"><span className="text-slate-500 text-[10px] block">Client</span><span className="text-slate-200 font-medium">{selected.clientName}</span></div>
                    {selected.pickupAgent && (
                      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 col-span-2">
                        <span className="text-slate-500 text-[10px] flex items-center gap-1"><UserCheck className="w-3 h-3" /> Pickup Agent (Hard Copy)</span>
                        <span className="text-slate-200 font-medium">{selected.pickupAgent}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => handleAccept(selected)} disabled={busyId === selected._id} className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-xs font-bold text-white"><ThumbsUp className="w-4 h-4" /> Accept Offer</button>
                  <button onClick={() => setRejectTarget(selected)} className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-xs font-bold text-slate-300"><ThumbsDown className="w-4 h-4" /> Reject</button>
                </div>
              </div>
            ) : (
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-8 text-center space-y-3">
                <Briefcase className="w-8 h-8 text-slate-600 mx-auto" />
                <h4 className="text-sm font-bold text-slate-300">No Job Selected</h4>
                <p className="text-xs text-slate-500">Select a job to review the fee and instruction before you respond.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* REJECT MODAL */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400"><ThumbsDown className="w-5 h-5" /></div>
              <div>
                <h3 className="text-sm font-bold text-white">Reject This Job?</h3>
                <p className="text-[11px] text-slate-500">{rejectTarget.directiveId} — {rejectTarget.title}</p>
              </div>
            </div>
            <textarea
              rows={2} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason (optional) — e.g. conflict of interest, fee too low"
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:border-rose-500 focus:outline-none"
            />
            <p className="text-xs text-slate-400">It will be reassigned to another firm. This cannot be undone.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setRejectTarget(null); setRejectReason(''); }} className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 hover:bg-slate-700">Cancel</button>
              <button onClick={confirmReject} disabled={busyId === rejectTarget._id} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-xs font-bold text-white">Confirm Reject</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}