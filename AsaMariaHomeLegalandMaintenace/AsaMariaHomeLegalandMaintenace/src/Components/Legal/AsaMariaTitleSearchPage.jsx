import React, { useEffect, useState } from 'react';
import {
  FileSearch, Search, AlertTriangle, CheckCircle2, Loader2, MapPin, Paperclip, FileText, Save, ShieldCheck, ShieldAlert, Inbox,
} from 'lucide-react';
import { getDirectiveWorkApi, saveTitleFindingsApi } from '../../api/legal/Assignlegalapi';

// WHAT THIS PAGE IS FOR
// Title searches are accepted on the Assigned Directives page (one inbox for everything).
// Once accepted, a title search shows up HERE so the counsel can record what the registry
// search found (owner, consent, encumbrances, caveats) and mark it clean or encumbered.
// The finished report is then mailed from Studio Mailer, which blocks sending until an
// outcome is recorded.

const EMPTY_FINDINGS = { registeredOwner: '', governorConsentStatus: '', encumbrances: '', courtCaveats: '' };

const FIELDS = [
  ['registeredOwner', 'Registered Owner'],
  ['governorConsentStatus', 'Governor Consent Status'],
  ['encumbrances', 'Encumbrances & Mortgages'],
  ['courtCaveats', 'Court Caveats / Lis Pendens'],
];

const OUTCOME_BADGE = {
  VERIFIED_CLEAN: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  ENCUMBERED: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  PENDING_SEARCH: 'bg-slate-800 text-slate-400 border-slate-700',
};

export function AsaMariaTitleSearchPage() {
  const [searches, setSearches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [findings, setFindings] = useState(EMPTY_FINDINGS);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await getDirectiveWorkApi({ kind: 'TITLE_SEARCH' });
        setSearches(res.data || []);
      } catch (err) {
        setError(err?.response?.data?.message || 'Could not load title searches.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const select = (s) => {
    setSelected(s);
    setFindings({ ...EMPTY_FINDINGS, ...(s.findings || {}) });
    setNotes(s.searchNotes || '');
    setSavedMsg('');
  };

  const save = async (outcomeStatus) => {
    try {
      setSaving(true);
      setError('');
      const res = await saveTitleFindingsApi(selected._id, { outcomeStatus, findings, searchNotes: notes });
      const updated = res.data.directive;
      setSearches((prev) => prev.map((s) => (s._id === updated._id ? updated : s)));
      setSelected(updated);
      setSavedMsg(
        outcomeStatus === 'PENDING_SEARCH'
          ? 'Draft saved.'
          : 'Outcome recorded. This search can now be mailed from Studio Mailer.'
      );
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not save findings.');
    } finally {
      setSaving(false);
    }
  };

  const q = query.toLowerCase();
  const filtered = searches.filter(
    (s) =>
      (s.propertyRef || '').toLowerCase().includes(q) ||
      (s.directiveId || '').toLowerCase().includes(q) ||
      (s.titleNumber || '').toLowerCase().includes(q) ||
      (s.clientName || '').toLowerCase().includes(q)
  );
  const editable = selected?.status === 'IN_PROGRESS';

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      <div>
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-2xl font-bold text-white tracking-tight">Title Verification & Registry Search</h1>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20">Registry Due Diligence</span>
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Accepted title searches appear here. Record what the registry found, set the outcome, then send the report from Studio Mailer.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> {error}
        </div>
      )}

      <div className="relative w-full md:w-96">
        <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search title no., property, client..."
          className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:border-teal-500 focus:outline-none"
        />
      </div>

      {loading ? (
        <div className="py-16 flex justify-center"><Loader2 className="w-6 h-6 text-teal-400 animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            {filtered.length === 0 && (
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-10 text-center space-y-2">
                <Inbox className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-300">No title searches yet</p>
                <p className="text-xs text-slate-500">Accept a title search in Assigned Directives and it moves here.</p>
              </div>
            )}
            {filtered.map((s) => {
              const outcome = s.outcomeStatus || 'PENDING_SEARCH';
              return (
                <div
                  key={s._id}
                  onClick={() => select(s)}
                  className={`p-5 rounded-2xl border cursor-pointer space-y-3 transition-all ${
                    selected?._id === s._id ? 'bg-slate-900 border-teal-500/50 ring-1 ring-teal-500/20' : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono font-bold text-slate-400">{s.directiveId}</span>
                        {s.titleType && <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-slate-800 text-teal-300 border border-slate-700">{s.titleType}</span>}
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border flex items-center gap-1 ${OUTCOME_BADGE[outcome]}`}>
                          {outcome === 'VERIFIED_CLEAN' ? <CheckCircle2 className="w-2.5 h-2.5" /> : outcome === 'ENCUMBERED' ? <AlertTriangle className="w-2.5 h-2.5" /> : null}
                          {outcome.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white leading-snug">{s.propertyRef}</h3>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 ${
                      s.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                    }`}>{s.status === 'COMPLETED' ? 'Completed & Mailed' : 'In Progress'}</span>
                  </div>
                  <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-slate-500" />{s.registryLocation || '—'}</span>
                    <span className="font-mono">Title: {s.titleNumber || '—'}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5">
            {selected ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5 sticky top-24">
                <div className="border-b border-slate-800 pb-4">
                  <span className="text-[10px] font-mono font-bold text-teal-400">{selected.directiveId}</span>
                  <h3 className="text-sm font-bold text-white mt-0.5">{selected.titleType || 'Title Search'}</h3>
                  <p className="text-xs text-slate-400">{selected.titleNumber}</p>
                </div>

                <p className="text-xs text-slate-300 bg-slate-950/80 p-3.5 rounded-xl border border-slate-800/80 leading-relaxed">{selected.instructionNote}</p>

                <div className="space-y-3">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Registry Search Findings</span>
                  {FIELDS.map(([key, label]) => (
                    <div key={key}>
                      <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">{label}</label>
                      <input
                        value={findings[key] || ''}
                        disabled={!editable}
                        onChange={(e) => setFindings({ ...findings, [key]: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:border-teal-500 focus:outline-none disabled:opacity-60"
                      />
                    </div>
                  ))}
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Legal Notes</label>
                    <textarea
                      rows={3} value={notes} disabled={!editable}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:border-teal-500 focus:outline-none disabled:opacity-60"
                    />
                  </div>
                </div>

                {(selected.attachments || []).length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1"><Paperclip className="w-3 h-3" /> Reports on file</span>
                    {selected.attachments.map((f, i) => (
                      <div key={i} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5 text-teal-400" /><span className="text-xs text-slate-200 truncate">{f.name}</span>
                      </div>
                    ))}
                  </div>
                )}

                {editable ? (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <div className="grid grid-cols-2 gap-2">
                      <button disabled={saving} onClick={() => save('VERIFIED_CLEAN')} className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-xs font-bold text-white flex items-center justify-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" /> Confirm Clean Title
                      </button>
                      <button disabled={saving} onClick={() => save('ENCUMBERED')} className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-xs font-bold text-white flex items-center justify-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5" /> Flag Encumbrance
                      </button>
                    </div>
                    <button disabled={saving} onClick={() => save('PENDING_SEARCH')} className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 flex items-center justify-center gap-1.5">
                      {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save Draft
                    </button>
                    {savedMsg && <p className="text-[11px] text-teal-400">{savedMsg}</p>}
                  </div>
                ) : (
                  <p className="text-xs text-emerald-400 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Mailed {selected.deliveredAt} — findings are locked.</p>
                )}
              </div>
            ) : (
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-8 text-center space-y-3">
                <FileSearch className="w-8 h-8 text-slate-600 mx-auto" />
                <h4 className="text-sm font-bold text-slate-300">No Title Search Selected</h4>
                <p className="text-xs text-slate-500">Select a search to record registry findings.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}