import React, { useState, useEffect } from 'react';
import {
  Settings,
  CreditCard,
  ShieldCheck,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Building2,
} from 'lucide-react';
import {
  getConstructionBankSettingsApi,
  updateConstructionBankSettingsApi,
} from '../../api/buildConsultingApi/buildConsulting.api';

export function AsaMariaBankPayoutSettings() {
  const [form, setForm] = useState({
    bankName: '',
    accountName: '',
    accountNumber: '',
    sortCode: '',
  });
  const [meta, setMeta] = useState({
    bvnStatus: 'NOT_SET',
    verificationDate: null,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    (async () => {
      try {
        const res = await getConstructionBankSettingsApi();
        if (res?.bankDetails) {
          setForm({
            bankName: res.bankDetails.bankName || '',
            accountName: res.bankDetails.accountName || '',
            accountNumber: res.bankDetails.accountNumber || '',
            sortCode: res.bankDetails.sortCode || '',
          });
          setMeta({
            bvnStatus: res.bankDetails.bvnStatus || 'NOT_SET',
            verificationDate: res.bankDetails.verificationDate || null,
          });
        }
      } catch (err) {
        setStatusMsg({
          type: 'error',
          text: err?.response?.data?.message || 'Could not load bank payout settings.',
        });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });
    setSaving(true);
    try {
      const res = await updateConstructionBankSettingsApi(form);
      if (res?.bankDetails) {
        setMeta({
          bvnStatus: res.bankDetails.bvnStatus,
          verificationDate: res.bankDetails.verificationDate,
        });
      }
      setStatusMsg({
        type: 'success',
        text: res?.message || 'Corporate bank account saved and synced with Finance Portal.',
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to save bank details.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-16 text-center text-slate-400 flex items-center justify-center gap-2 text-xs font-mono">
        <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
        <span>Loading corporate bank payout settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* HEADER BANNER */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <Settings className="w-4 h-4" />
            <span>AsaMaria Partner Portal • Financial Security</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Bank Payout Settings</h1>
          <p className="text-xs text-slate-300 mt-1">
            Configure your corporate banking destination. This account appears automatically in the Finance Portal when you initiate tranche payouts.
          </p>
        </div>

        <div
          className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-mono font-bold shrink-0 border ${
            meta.bvnStatus === 'VERIFIED'
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
              : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{meta.bvnStatus === 'VERIFIED' ? 'Payout Account Active' : 'Setup Required'}</span>
        </div>
      </div>

      {statusMsg.text && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center gap-2 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* FORM CARD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-2 bg-slate-900 border border-slate-800 shadow-lg rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-white font-mono uppercase tracking-wider flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-amber-400" /> Primary Disbursal Corporate Account
            </h2>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1.5">
                Financial Institution (Bank Name) *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Guaranty Trust Bank (GTBank), Zenith Bank, Access Bank"
                value={form.bankName}
                onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1.5">
                Corporate Account Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., APEX CIVIL & STRUCTURAL ENG LTD"
                value={form.accountName}
                onChange={(e) => setForm({ ...form, accountName: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-amber-400 font-mono font-bold text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1.5">
                  NUBAN Account Number (10 Digits) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  placeholder="0123458831"
                  value={form.accountNumber}
                  onChange={(e) =>
                    setForm({ ...form, accountNumber: e.target.value.replace(/\D/g, '') })
                  }
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono font-bold text-sm tracking-widest focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1.5">
                  Bank Sort Code (Optional)
                </label>
                <input
                  type="text"
                  placeholder="058-152014"
                  value={form.sortCode}
                  onChange={(e) => setForm({ ...form, sortCode: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 font-mono text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving Bank Account...' : 'Save & Sync Bank Details'}
            </button>
          </div>
        </form>

        {/* FINANCE SYNC SIDEBAR */}
        <div className="bg-slate-900 border border-slate-800 shadow-lg rounded-2xl p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase">
              <Building2 className="w-4 h-4" /> Finance Treasury Sync
            </div>
            <h3 className="text-sm font-bold text-white">Direct Treasury Routing</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              When you initiate a 10% tranche payout from your Settlement Ledger, these exact bank credentials are transmitted to the AsaMaria Finance Portal for authorization and wire disbursement.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-400 space-y-1.5">
            <p>
              Account Status:{' '}
              <strong className={meta.bvnStatus === 'VERIFIED' ? 'text-emerald-400' : 'text-amber-400'}>
                {meta.bvnStatus === 'VERIFIED' ? 'SYNCED TO FINANCE' : 'PENDING ENTRY'}
              </strong>
            </p>
            {meta.verificationDate && (
              <p>
                Last Updated: <strong className="text-slate-200">{meta.verificationDate}</strong>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}