import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';
import {
  fetchFinancialDashboardApi,
  updateFinancePayoutStageApi,
} from '../../api/financeApi/finance.api';

const NGN = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(amount || 0);

const STAGE_STYLES = {
  INITIATED: {
    label: '1. Initiated',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    dot: 'bg-amber-600',
    actionLabel: 'Move to In Progress',
    nextStage: 'IN_PROGRESS',
    btnStyle: 'bg-amber-700 hover:bg-amber-800 text-white',
  },
  IN_PROGRESS: {
    label: '2. In Progress',
    badge: 'bg-sky-100 text-sky-900 border-sky-300',
    dot: 'bg-sky-600',
    actionLabel: 'Mark as Paid',
    nextStage: 'PAID',
    btnStyle: 'bg-emerald-800 hover:bg-emerald-900 text-white',
  },
  PAID: {
    label: '3. Paid',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    dot: 'bg-emerald-600',
    actionLabel: 'Settled & Paid',
    nextStage: null,
    btnStyle: 'bg-stone-100 text-stone-400 cursor-not-allowed',
  },
};

export default function AsaMariaFinancialDashboard() {
  const navigate = useNavigate();

  const [summary, setSummary] = useState({
    totalPendingEscrow: 0,
    totalInitiatedAmount: 0,
    totalInProgressAmount: 0,
    totalClearedAmount: 0,
  });
  const [streams, setStreams] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [stageFilter, setStageFilter] = useState('ALL');
  const [streamFilter, setStreamFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Transaction PIN Modal state
  const [pinTarget, setPinTarget] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await fetchFinancialDashboardApi();
      setSummary(res.summary || {});
      setStreams(res.streams || []);
      setWithdrawals(res.withdrawals || []);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to load financial dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleConfirmPin = async (pin) => {
    if (!pinTarget) return;
    await updateFinancePayoutStageApi(pinTarget.item.id, pinTarget.nextStage, pin);
    await loadDashboard();
  };

  const filteredWithdrawals = withdrawals.filter((w) => {
    const matchesStage = stageFilter === 'ALL' || w.stage === stageFilter;
    const matchesStream = streamFilter === 'ALL' || w.streamId === streamFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      w.id.toLowerCase().includes(q) ||
      w.beneficiary.toLowerCase().includes(q) ||
      w.streamTitle.toLowerCase().includes(q);
    return matchesStage && matchesStream && matchesSearch;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <p className="text-stone-600 font-bold tracking-wide animate-pulse">
          Loading AsaMaria Financial Command Center...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 font-sans">
      <header className="bg-stone-950 text-[#FAF8F5] border-b border-stone-800 px-6 lg:px-10 py-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              <p className="text-xs uppercase tracking-[0.22em] text-amber-400 font-semibold">
                AsaMaria Treasury & Escrow Operations
              </p>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight mt-1">
              Financial Management & Payout Control
            </h1>
            <p className="text-stone-400 text-sm mt-1">
              Multi-stream escrow balances and 3-stage withdrawal workflow (Initiated → In Progress → Paid)
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-10">
        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-sm font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Executive Summary Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-stone-500 font-semibold">
              Total Escrow Reserve
            </p>
            <p className="text-2xl font-extrabold text-stone-900 mt-2">
              {NGN(summary.totalPendingEscrow)}
            </p>
            <p className="text-xs text-stone-500 mt-1">Across all 5 fee streams</p>
          </div>

          <div className="bg-white border border-amber-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-amber-800 font-semibold">
              Stage 1: Initiated Queue
            </p>
            <p className="text-2xl font-extrabold text-amber-900 mt-2">
              {NGN(summary.totalInitiatedAmount)}
            </p>
            <p className="text-xs text-stone-500 mt-1">Awaiting treasury verification</p>
          </div>

          <div className="bg-white border border-sky-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-sky-800 font-semibold">
              Stage 2: In Progress
            </p>
            <p className="text-2xl font-extrabold text-sky-900 mt-2">
              {NGN(summary.totalInProgressAmount)}
            </p>
            <p className="text-xs text-stone-500 mt-1">Processing bank settlement</p>
          </div>

          <div className="bg-white border border-emerald-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-emerald-800 font-semibold">
              Stage 3: Paid & Settled
            </p>
            <p className="text-2xl font-extrabold text-emerald-900 mt-2">
              {NGN(summary.totalClearedAmount)}
            </p>
            <p className="text-xs text-stone-500 mt-1">Completed disbursements</p>
          </div>
        </section>

        {/* 5 Financial Stream Directory Cards */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-stone-900">
              Fee & Escrow Streams (Click Any Stream to Open Dedicated Ledger)
            </h2>
            <span className="text-xs text-stone-500 font-medium">5 Active Accounts</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {streams.map((stream) => (
              <div
                key={stream.id}
                onClick={() => navigate(stream.path)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') navigate(stream.path);
                }}
                className="group bg-white hover:bg-stone-900 border border-stone-200 hover:border-stone-900 rounded-xl p-5 transition-all cursor-pointer shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 group-hover:text-amber-400">
                      {stream.pendingCount} Active
                    </span>
                    <span className="text-stone-400 group-hover:text-amber-400 text-sm font-bold transition-transform group-hover:translate-x-0.5">
                      →
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-stone-900 group-hover:text-white mt-2">
                    {stream.title}
                  </h3>
                </div>

                <div className="mt-5 pt-4 border-t border-stone-100 group-hover:border-stone-800">
                  <p className="text-[11px] uppercase tracking-wider text-stone-500 group-hover:text-stone-400">
                    Escrow Balance
                  </p>
                  <p className="text-lg font-extrabold text-stone-900 group-hover:text-amber-300 mt-0.5">
                    {NGN(stream.totalReserve)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Withdrawal Workflow Ledger */}
        <section className="bg-white border border-stone-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-6 border-b border-stone-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Withdrawal & Disbursement Pipeline
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Track every payout through Initiated, In Progress, and Paid stages
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, beneficiary..."
                className="text-sm border border-stone-300 rounded-lg px-3.5 py-2 bg-[#FAF8F5] focus:outline-none focus:border-stone-900"
              />

              <select
                value={streamFilter}
                onChange={(e) => setStreamFilter(e.target.value)}
                className="text-sm border border-stone-300 rounded-lg px-3 py-2 bg-[#FAF8F5] focus:outline-none focus:border-stone-900"
              >
                <option value="ALL">All Fee Streams</option>
                {streams.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>

              <select
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                className="text-sm border border-stone-300 rounded-lg px-3 py-2 bg-[#FAF8F5] focus:outline-none focus:border-stone-900"
              >
                <option value="ALL">All Stages</option>
                <option value="INITIATED">1. Initiated</option>
                <option value="IN_PROGRESS">2. In Progress</option>
                <option value="PAID">3. Paid</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-100/80 border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-600 font-bold">
                  <th className="py-3.5 px-5">Ref ID & Date</th>
                  <th className="py-3.5 px-5">Fee Stream</th>
                  <th className="py-3.5 px-5">Beneficiary & Account</th>
                  <th className="py-3.5 px-5">Amount</th>
                  <th className="py-3.5 px-5">Withdrawal Stage</th>
                  <th className="py-3.5 px-5 text-right">Workflow Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-sm">
                {filteredWithdrawals.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-10 text-center text-stone-500">
                      No withdrawal records match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredWithdrawals.map((item) => {
                    const st = STAGE_STYLES[item.stage] || STAGE_STYLES.INITIATED;
                    return (
                      <tr key={item.id} className="hover:bg-[#FAF8F5]/70 transition">
                        <td className="py-4 px-5">
                          <span className="font-mono font-bold text-stone-900">{item.id}</span>
                          <p className="text-xs text-stone-500 mt-0.5">{item.date}</p>
                        </td>

                        <td className="py-4 px-5">
                          <button
                            onClick={() => navigate(item.path)}
                            className="font-semibold text-stone-900 hover:text-amber-700 underline decoration-stone-300 underline-offset-4 cursor-pointer text-left"
                          >
                            {item.streamTitle}
                          </button>
                          <p className="text-xs text-stone-500 mt-0.5 line-clamp-1">{item.notes}</p>
                        </td>

                        <td className="py-4 px-5">
                          <p className="font-semibold text-stone-900">{item.beneficiary}</p>
                          <p className="text-xs text-stone-500 mt-0.5">{item.accountDetails}</p>
                        </td>

                        <td className="py-4 px-5 font-extrabold text-stone-900">
                          {NGN(item.amount)}
                        </td>

                        <td className="py-4 px-5">
                          <span
                            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border ${st.badge}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`}></span>
                            {st.label}
                          </span>
                        </td>

                        <td className="py-4 px-5 text-right">
                          <button
                            disabled={!st.nextStage}
                            onClick={() =>
                              st.nextStage &&
                              setPinTarget({ item, nextStage: st.nextStage, label: st.actionLabel })
                            }
                            className={`text-xs font-bold px-3.5 py-2 rounded-lg transition ${st.btnStyle} ${
                              st.nextStage ? 'cursor-pointer' : ''
                            }`}
                          >
                            {st.actionLabel}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <TransactionPinModal
        open={Boolean(pinTarget)}
        onClose={() => setPinTarget(null)}
        onConfirm={handleConfirmPin}
        title={pinTarget?.nextStage === 'PAID' ? 'Authorize Payout (Paid)' : 'Advance Payout Stage'}
        description="Enter your 4-digit staff Transaction PIN to confirm this treasury action."
        confirmLabel={pinTarget?.nextStage === 'PAID' ? 'Mark as Paid' : 'Confirm'}
        details={
          pinTarget
            ? [
                { label: 'Reference', value: pinTarget.item.id },
                { label: 'Stream', value: pinTarget.item.streamTitle },
                { label: 'Beneficiary', value: pinTarget.item.beneficiary },
                { label: 'Amount', value: NGN(pinTarget.item.amount) },
              ]
            : []
        }
      />
    </div>
  );
}