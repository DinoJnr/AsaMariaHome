import React, { useState, useEffect, useCallback } from 'react';
import {
  Wallet,
  ArrowUpRight,
  Send,
  ShieldCheck,
  Percent,
  Lock,
  BadgeCheck,
  Loader2,
  Clock,
} from 'lucide-react';
import {
  getPartnerWorkspaceProjectsApi,
  requestPartnerTrancheSettlementApi,
} from '../../api/buildConsultingApi/buildConsulting.api';

export function AsaMariaPartnerSettlementLedger() {
  const [projects, setProjects] = useState([]);
  const [pendingPayouts, setPendingPayouts] = useState([]);
  const [balances, setBalances] = useState(null);
  const [loading, setLoading] = useState(true);
  const [settlingId, setSettlingId] = useState(null);

  const loadWorkspace = useCallback(async () => {
    try {
      const res = await getPartnerWorkspaceProjectsApi();
      const all = res?.data?.projects || [];
      setProjects(all.filter((p) => p.assignedPartner || p.quotingPartner));
      setPendingPayouts(res?.data?.pendingPayouts || []);
      setBalances(res?.data?.balances || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleSettle = async (mongoId) => {
    setSettlingId(mongoId);
    try {
      const res = await requestPartnerTrancheSettlementApi(mongoId);
      alert(res?.message || 'Payout request sent to Finance Portal for authorization.');
      await loadWorkspace();
    } catch (err) {
      alert(err.response?.data?.message || 'Settlement request failed.');
    } finally {
      setSettlingId(null);
    }
  };

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(val || 0);

  if (loading) {
    return (
      <div className="p-16 text-center text-slate-400 flex items-center justify-center gap-2 text-xs font-mono">
        <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
        <span>Loading escrow tranche settlement ledger...</span>
      </div>
    );
  }

  const rowFor = (p) => balances?.projects?.find((r) => r.projectId === String(p._id));

  const totalEarned = balances?.earned || 0;
  const totalSettled = balances?.paid || 0;
  const totalPendingFinance = balances?.awaiting || 0;
  const totalAvailable = balances?.availableToInitiate || 0;

  return (
    <div className="space-y-6 font-sans">
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <Wallet className="w-4 h-4" />
            <span>AsaMaria Deposit-Based Tranche Settlement Ledger</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Partner Settlement Ledger</h1>
          <p className="text-xs text-slate-300 mt-1">
            Your 10% consulting & engineering share is calculated on the{' '}
            <span className="text-amber-400 font-semibold">base project value funded</span> (Client Deposit ÷ 1.125).
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-950 px-3.5 py-2 rounded-2xl border border-slate-800 text-xs shrink-0">
          <BadgeCheck className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-white">Verified Partner Settlement Active</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-300">Total 10% Fee Earned</span>
            <Percent className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-xl font-bold text-amber-400 font-mono">{formatCurrency(totalEarned)}</p>
        </div>

        <div className="p-5 rounded-2xl bg-amber-500 border border-amber-400 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-extrabold text-slate-950">Available To Initiate</span>
            <ArrowUpRight className="w-4 h-4 text-slate-950" />
          </div>
          <p className="text-xl font-extrabold text-slate-950 font-mono">
            {formatCurrency(totalAvailable)}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-sky-500/30 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-sky-400">Awaiting Finance Approval</span>
            <Clock className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-xl font-bold text-sky-400 font-mono">
            {formatCurrency(totalPendingFinance)}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-300">Total Settled (Paid Out)</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xl font-bold text-white font-mono">{formatCurrency(totalSettled)}</p>
        </div>
      </div>

      <div className="space-y-4">
        {projects.filter(rowFor).map((p) => {
          const funded = Number(p.fundedAmount) || 0;
          const { earned: earned10, paid: settled, awaiting, availableToInitiate: payable } = rowFor(p);
          const pendingIds = pendingPayouts
            .filter((req) => String(req.projectId) === String(p._id))
            .map((req) => req.requestId)
            .join(', ');

          return (
            <div
              key={p._id}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4"
            >
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono text-amber-400 font-bold">{p.ticketId}</span>
                  <h3 className="text-sm font-bold text-white">{p.title}</h3>
                  <p className="text-xs text-slate-400">Client: {p.clientName}</p>
                </div>

                {payable > 0 ? (
                  <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold">
                    Ready For Payout
                  </span>
                ) : awaiting > 0 ? (
                  <span className="px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-400 text-xs font-mono font-bold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Awaiting Finance {pendingIds && `(${pendingIds})`}
                  </span>
                ) : funded > 0 ? (
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold">
                    Settled Up-To-Date
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-mono flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Awaiting Client Deposit
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 font-mono text-[10px] uppercase block">
                    Client Escrow Funded
                  </span>
                  <p className="font-bold font-mono text-white text-sm">{formatCurrency(funded)}</p>
                </div>
                <div className="bg-amber-500/15 p-3 rounded-xl border border-amber-500/30">
                  <span className="text-amber-300 font-mono text-[10px] uppercase block">
                    Your 10% Share (of Base)
                  </span>
                  <p className="font-bold font-mono text-amber-400 text-sm">
                    {formatCurrency(earned10)}
                  </p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 font-mono text-[10px] uppercase block">
                    Already Settled
                  </span>
                  <p className="font-mono text-slate-200 text-sm">{formatCurrency(settled)}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 font-mono text-[10px] uppercase block">
                    Available To Initiate
                  </span>
                  <p className="font-bold font-mono text-sm text-emerald-400">{formatCurrency(payable)}</p>
                  {awaiting > 0 && (
                    <p className="font-mono text-[10px] text-sky-400">
                      Awaiting approval: {formatCurrency(awaiting)}
                    </p>
                  )}
                </div>
              </div>

              {payable > 0 && (
                <div className="flex justify-end pt-2 border-t border-slate-800">
                  <button
                    onClick={() => handleSettle(p._id)}
                    disabled={settlingId === p._id}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {settlingId === p._id
                      ? 'Routing to Finance...'
                      : `Initiate Payout (${formatCurrency(payable)})`}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}