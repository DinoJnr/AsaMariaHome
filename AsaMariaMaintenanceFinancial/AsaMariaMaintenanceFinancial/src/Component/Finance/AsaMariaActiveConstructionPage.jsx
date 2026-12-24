import React, { useState, useEffect, useCallback } from 'react';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal'; // adjust path if needed
import {
  fetchActiveConstructionProjectsApi,
  recordConstructionDepositApi,
  executeConstructionWireApi,
} from '../../api/financeApi/finance.api';

const NGN = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(amount || 0);

export default function AsaMariaActiveConstructionPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [wireAmount, setWireAmount] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState(null);
  const [pinAction, setPinAction] = useState(null);

  const loadProjects = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchActiveConstructionProjectsApi();
      const list = res.projects || [];
      setProjects(list);
      setSelectedProjectId((prev) =>
        prev && list.some((p) => p.id === prev) ? prev : list[0]?.id || ''
      );
    } catch (err) {
      console.error('Error loading active construction projects:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const activeProject = projects.find((p) => p.id === selectedProjectId) || projects[0] || null;

  const feePct = activeProject?.serviceChargePercent || 12.5;
  const divisor = 1 + feePct / 100;

  const clientFundingRatio = activeProject
    ? Math.min(1, activeProject.totalClientDeposited / (activeProject.grandTotalWithFee || 1))
    : 0;

  const constructionNetPoolEarned = activeProject
    ? activeProject.netSitePool ?? Math.round(activeProject.totalClientDeposited / divisor)
    : 0;

  const totalServiceChargeEarned = activeProject
    ? activeProject.totalServiceCharge ??
      Math.max(0, activeProject.totalClientDeposited - constructionNetPoolEarned)
    : 0;

  const contractorFeeShare = activeProject
    ? activeProject.contractorFeeShare ?? Math.round(constructionNetPoolEarned * 0.1)
    : 0;

  const asamariaPlatformShare = activeProject
    ? activeProject.asamariaFeeShare ??
      Math.max(0, totalServiceChargeEarned - contractorFeeShare)
    : 0;

  const remainingUnpaidConstructionPool = activeProject
    ? Math.max(0, constructionNetPoolEarned - (activeProject.constructionPaidOutToSite || 0))
    : 0;

  const remainingToCompleteBaseBudget = activeProject
    ? Math.max(0, activeProject.baseProjectCost - constructionNetPoolEarned)
    : 0;

  const previewBase = Number(depositAmount) > 0 ? Math.round(Number(depositAmount) / divisor) : 0;
  const previewContractor = Math.round(previewBase * 0.1);
  const previewAsamaria = Math.max(0, Number(depositAmount) - previewBase - previewContractor);

  const handleRecordClientDeposit = (e) => {
    e.preventDefault();
    const num = Number(depositAmount);
    if (!activeProject || !num || num <= 0) return;

    setPinAction({
      title: 'Record Client Deposit',
      confirmLabel: 'Record Deposit',
      details: [
        { label: 'Project', value: activeProject.id },
        { label: 'Deposit', value: NGN(num) },
        { label: 'Site Pool Credit', value: NGN(previewBase) },
      ],
      run: async (pin) => {
        await recordConstructionDepositApi(activeProject.id, num, pin);
        setDepositAmount('');
        setFeedbackMsg({
          type: 'success',
          text: `Recorded client deposit of ${NGN(num)}. Base project pool, 10% Contractor Fee, and 2.5% AsaMaria Service Charge updated.`,
        });
        await loadProjects();
      },
    });
  };

  const handleWireToConstructionFirm = (e) => {
    e.preventDefault();
    const num = Number(wireAmount);
    if (!activeProject || !num || num <= 0) return;

    if (num > remainingUnpaidConstructionPool) {
      setFeedbackMsg({
        type: 'error',
        text: `Amount exceeds available net construction funds (${NGN(remainingUnpaidConstructionPool)}).`,
      });
      return;
    }

    setPinAction({
      title: 'Authorize Construction Wire',
      confirmLabel: 'Execute Wire',
      details: [
        { label: 'Project', value: activeProject.id },
        { label: 'Recipient', value: activeProject.firm.name },
        { label: 'Amount', value: NGN(num) },
      ],
      run: async (pin) => {
        await executeConstructionWireApi(activeProject.id, num, pin);
        setWireAmount('');
        setFeedbackMsg({
          type: 'success',
          text: `Disbursed ${NGN(num)} to ${activeProject.firm.name} (${activeProject.firm.bankName}).`,
        });
        await loadProjects();
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <p className="text-stone-600 font-bold animate-pulse">
          Loading Active Site Construction Escrow...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 font-sans">
      <header className="bg-stone-950 text-[#FAF8F5] border-b border-stone-800 px-6 lg:px-10 py-6">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
              AsaMaria Construction Treasury • {feePct}% Markup Split (10% Partner / 2.5% Platform)
            </p>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight mt-1">
              Active Site Construction Payouts & Escrow Split
            </h1>
            <p className="text-stone-400 text-sm mt-1">
              Every client deposit is partitioned on base project value (Deposited ÷ {divisor}): Base Site Pool · 10% Contractor Fee · 2.5% AsaMaria Service Charge
            </p>
          </div>

          {projects.length > 0 && (
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold uppercase tracking-wider text-stone-400">
                Active Project:
              </label>
              <select
                value={selectedProjectId}
                onChange={(e) => {
                  setSelectedProjectId(e.target.value);
                  setFeedbackMsg(null);
                }}
                className="text-sm font-bold bg-stone-900 text-white border border-stone-700 rounded-lg px-4 py-2.5 focus:outline-none focus:border-amber-400"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} — {p.projectName}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-8">
        {feedbackMsg && (
          <div
            className={`p-4 rounded-xl border text-sm font-semibold flex items-center justify-between ${
              feedbackMsg.type === 'error'
                ? 'bg-rose-50 border-rose-300 text-rose-900'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
            }`}
          >
            <span>{feedbackMsg.text}</span>
            <button onClick={() => setFeedbackMsg(null)} className="font-bold ml-4 cursor-pointer">
              ✕
            </button>
          </div>
        )}

        {!activeProject ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center">
            <p className="text-stone-600 font-bold">
              No active BuildHome construction projects found in escrow yet.
            </p>
          </div>
        ) : (
          <>
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Client / Project Owner Details
                  </span>
                  <span className="text-xs font-mono font-bold bg-stone-100 text-stone-800 px-2.5 py-1 rounded">
                    {activeProject.client.clientId}
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-stone-900 mt-3">
                  {activeProject.client.name}
                </h2>
                <p className="text-sm text-stone-600 font-medium mt-0.5">
                  Project: {activeProject.projectName}
                </p>
                <div className="mt-4 pt-3 border-t border-stone-100 grid grid-cols-2 gap-2 text-xs text-stone-700">
                  <p>
                    <span className="font-bold text-stone-900">Email:</span>{' '}
                    {activeProject.client.email}
                  </p>
                  <p>
                    <span className="font-bold text-stone-900">Phone:</span>{' '}
                    {activeProject.client.phone}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                    Assigned Construction Firm & Bank Account
                  </span>
                  <span className="text-xs font-bold bg-emerald-100 text-emerald-900 px-2.5 py-1 rounded">
                    Verified Partner
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-stone-900 mt-3">
                  {activeProject.firm.name}
                </h2>
                <p className="text-sm text-stone-600 font-medium mt-0.5">
                  Lead Engineer: {activeProject.firm.contactPerson} • {activeProject.firm.phone}
                </p>
                <div className="mt-4 pt-3 border-t border-stone-100 bg-[#FAF8F5] p-3 rounded-lg text-xs">
                  <p className="font-bold text-stone-900">
                    {activeProject.firm.bankName} —{' '}
                    <span className="font-mono text-sm">{activeProject.firm.accountNumber}</span>
                  </p>
                  <p className="text-stone-500 mt-0.5">
                    Account Name: {activeProject.firm.accountName}
                  </p>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  1. Project Contract Value
                </span>
                <p className="text-2xl font-extrabold text-stone-900 mt-2">
                  {NGN(activeProject.grandTotalWithFee)}
                </p>
                <div className="mt-3 pt-2 border-t border-stone-100 text-xs text-stone-600 space-y-1">
                  <p>Base Site Cost: {NGN(activeProject.baseProjectCost)}</p>
                  <p>
                    Service Charge ({feePct}%):{' '}
                    {NGN(activeProject.grandTotalWithFee - activeProject.baseProjectCost)}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-sky-200 rounded-2xl p-5 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-900">
                  2. Total Paid by Client (Escrow In)
                </span>
                <p className="text-2xl font-extrabold text-sky-950 mt-2">
                  {NGN(activeProject.totalClientDeposited)}
                </p>
                <div className="mt-3">
                  <div className="w-full bg-sky-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-sky-700 h-full transition-all"
                      style={{ width: `${Math.round(clientFundingRatio * 100)}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-sky-800 font-semibold mt-1.5">
                    {Math.round(clientFundingRatio * 100)}% of Total Contract Funded
                  </p>
                </div>
              </div>

              <div className="bg-stone-900 text-white border border-stone-800 rounded-2xl p-5 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                  3. Total Service Charge ({feePct}% of Base)
                </span>
                <p className="text-2xl font-extrabold text-amber-300 mt-2">
                  {NGN(totalServiceChargeEarned)}
                </p>
                <div className="mt-3 pt-2 border-t border-stone-800 text-xs text-stone-300 space-y-1">
                  <p className="flex justify-between">
                    <span className="text-stone-400">Contractor Fee (10%):</span>
                    <span className="font-bold text-white">{NGN(contractorFeeShare)}</span>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-stone-400">AsaMaria Cut (2.5%):</span>
                    <span className="font-bold text-emerald-400">{NGN(asamariaPlatformShare)}</span>
                  </p>
                </div>
              </div>

              <div className="bg-emerald-50/80 border border-emerald-300 rounded-2xl p-5 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                  4. Net Site Construction Pool (Base Funded)
                </span>
                <p className="text-2xl font-extrabold text-emerald-950 mt-2">
                  {NGN(constructionNetPoolEarned)}
                </p>
                <div className="mt-3 pt-2 border-t border-emerald-200/70 text-xs space-y-1">
                  <p className="text-emerald-900 font-semibold">
                    Already Paid to Site: {NGN(activeProject.constructionPaidOutToSite)}
                  </p>
                  <p className="text-amber-900 font-extrabold">
                    Remaining Unpaid Now: {NGN(remainingUnpaidConstructionPool)}
                  </p>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
                <h3 className="text-base font-extrabold text-stone-900">
                  Log Incoming Client Deposit (Auto-Splits {feePct}% Markup)
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  When the client pays their next construction tranche, record it here to partition Base Site Pool, 10% Contractor Fee, and 2.5% AsaMaria Service Charge.
                </p>

                <form onSubmit={handleRecordClientDeposit} className="mt-4 space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                      Client Deposit Amount (NGN)
                    </label>
                    <input
                      type="number"
                      min="1000"
                      required
                      placeholder="e.g., 675000000"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      className="w-full border border-stone-300 rounded-lg px-4 py-2.5 text-sm font-semibold"
                    />
                  </div>

                  {Number(depositAmount) > 0 && (
                    <div className="bg-[#FAF8F5] border border-stone-200 rounded-lg p-3 text-xs space-y-1">
                      <p className="flex justify-between">
                        <span className="text-stone-600">Construction Partner Fee (10% of Base):</span>
                        <span className="font-bold text-stone-900">{NGN(previewContractor)}</span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-stone-600">AsaMaria Service Charge (2.5% of Base):</span>
                        <span className="font-bold text-amber-800">{NGN(previewAsamaria)}</span>
                      </p>
                      <p className="flex justify-between pt-1 border-t border-stone-200">
                        <span className="text-stone-600">Net Construction Site Credit (Base):</span>
                        <span className="font-bold text-emerald-800">{NGN(previewBase)}</span>
                      </p>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm py-3 rounded-lg transition cursor-pointer"
                  >
                    + Record Client Deposit & Apply {feePct}% Split
                  </button>
                </form>
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-stone-900">
                    Disburse Funds to Construction Site
                  </h3>
                  <span className="text-xs font-bold text-emerald-900 bg-emerald-100 px-2.5 py-1 rounded">
                    Available: {NGN(remainingUnpaidConstructionPool)}
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-1">
                  Send part or all of the available net construction funds directly to{' '}
                  <span className="font-bold text-stone-800">{activeProject.firm.name}</span>.
                </p>

                <form onSubmit={handleWireToConstructionFirm} className="mt-4 space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold uppercase tracking-wider text-stone-600">
                        Amount to Wire to Site (NGN)
                      </label>
                      {remainingUnpaidConstructionPool > 0 && (
                        <button
                          type="button"
                          onClick={() => setWireAmount(String(Math.round(remainingUnpaidConstructionPool)))}
                          className="text-xs font-bold text-amber-700 hover:underline cursor-pointer"
                        >
                          Max ({NGN(remainingUnpaidConstructionPool)})
                        </button>
                      )}
                    </div>
                    <input
                      type="number"
                      min="1000"
                      required
                      placeholder="Enter disbursement amount"
                      value={wireAmount}
                      onChange={(e) => setWireAmount(e.target.value)}
                      className="w-full border border-stone-300 rounded-lg px-4 py-2.5 text-sm font-semibold"
                    />
                  </div>

                  <div className="bg-[#FAF8F5] border border-stone-200 rounded-lg p-3 text-xs text-stone-600 flex justify-between">
                    <span>Remaining Unfunded Base Budget (Future Tranches):</span>
                    <span className="font-bold text-stone-900">
                      {NGN(remainingToCompleteBaseBudget)}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={remainingUnpaidConstructionPool <= 0}
                    className={`w-full font-bold text-sm py-3 rounded-lg transition ${
                      remainingUnpaidConstructionPool > 0
                        ? 'bg-emerald-800 hover:bg-emerald-900 text-white cursor-pointer'
                        : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    Execute Wire to {activeProject.firm.name}
                  </button>
                </form>
              </div>
            </section>
          </>
        )}
      </main>

      <TransactionPinModal
        open={Boolean(pinAction)}
        onClose={() => setPinAction(null)}
        onConfirm={(pin) => pinAction?.run(pin)}
        title={pinAction?.title || 'Confirm with your PIN'}
        description="Enter your 4-digit staff Transaction PIN to continue."
        confirmLabel={pinAction?.confirmLabel || 'Confirm'}
        details={pinAction?.details || []}
      />
    </div>
  );
}