import React, { useState } from 'react';
import {
  Download,
  CheckCircle2,
  ShieldAlert,
  Check,
  X,
  Wallet,
  History,
  Plus,
  Layers,
  FileText,
} from 'lucide-react';
import { downloadBoqPdfDocument } from '../../utils/boqPdfGenerator';

export function PDFQuoteViewer({
  project,
  walletBalance = 0,
  onSelectTier,
  onQuoteDecision,
  onFundEscrow,
}) {
  const [fundingInput, setFundingInput] = useState('');
  const [showFundModal, setShowFundModal] = useState(false);

  const selectedTierKey = project?.selectedTier || 'medium';
  const activeTierData = project?.tiers?.[selectedTierKey];

  const userBudget = Number(project?.userBudget || 0);
  const directCost = Number(
    activeTierData?.directCost || project?.evaluatedBudget || userBudget || 0
  );
  const serviceChargeRate = (Number(project?.serviceChargePercent) || 12.5) / 100;
  const serviceFee = directCost * serviceChargeRate;
  const totalTargetCost = directCost + serviceFee;

  const fundedAmount = Number(project?.fundedAmount || 0);
  const remainingBalance = Math.max(0, totalTargetCost - fundedAmount);

  const activeBreakdown = activeTierData?.breakdown || [];

  const handleDepositSubmit = (e) => {
    e.preventDefault();
    const num = Number(fundingInput);
    if (!num || num <= 0 || num > Number(walletBalance || 0)) return;
    onFundEscrow(num);
    setFundingInput('');
    setShowFundModal(false);
  };

  return (
    <div className="space-y-6">
      {/* HEADER WITH DUAL PDF DOWNLOAD BUTTONS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold mb-2">
            <CheckCircle2 className="w-3.5 h-3.5" /> 3-Tier BOQ Assessment
          </div>
          <h3 className="text-lg font-bold text-white">Official Construction BOQ & Package Tiers</h3>
          <p className="text-xs text-slate-300 mt-0.5">Project ID: #{project?.id}</p>
        </div>

        {project?.tiers && (
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => downloadBoqPdfDocument(project, 'ALL')}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white transition-colors"
            >
              <FileText className="w-4 h-4 text-amber-400" /> Download All 3 Tiers PDF
            </button>
            <button
              type="button"
              onClick={() => downloadBoqPdfDocument(project, selectedTierKey)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
            >
              <Download className="w-4 h-4" /> Download Selected Tier PDF
            </button>
          </div>
        )}
      </div>

      {/* 3-TIER PACKAGE SELECTOR */}
      {project?.tiers ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-amber-400" /> Select Your Preferred Build Tier
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {project.status === 'Quotation Ready'
                ? 'Click a tier to inspect, download PDF, & approve'
                : 'Locked Contract Tier'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {Object.entries(project.tiers).map(([key, tier]) => {
              if (!tier) return null;
              const isSelected = selectedTierKey === key;
              const tierTotalWithFee = tier.directCost * (1 + serviceChargeRate);
              const isLocked = project.status !== 'Quotation Ready';

              return (
                <div
                  key={key}
                  onClick={() => !isLocked && onSelectTier && onSelectTier(key)}
                  className={`p-4 rounded-2xl border transition-all flex flex-col justify-between relative overflow-hidden ${
                    isLocked ? 'cursor-default' : 'cursor-pointer'
                  } ${
                    isSelected
                      ? 'bg-slate-950 border-amber-500 ring-2 ring-amber-500/30'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700 opacity-85'
                  }`}
                >
                  {key === 'medium' && (
                    <div className="absolute -top-3 -right-8 bg-amber-500 text-slate-950 font-bold text-[9px] uppercase tracking-wider py-1 px-8 rotate-45">
                      Popular
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                          isSelected
                            ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                      >
                        {tier.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 leading-snug">{tier.subtitle}</p>
                    <p
                      className={`text-lg font-extrabold font-mono mt-3 ${
                        isSelected ? 'text-amber-400' : 'text-white'
                      }`}
                    >
                      ₦{Math.round(tierTotalWithFee).toLocaleString()}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-800 space-y-2">
                    <div className="text-[10px] font-mono text-slate-400 flex justify-between">
                      <span>Direct BOQ: ₦{Number(tier.directCost).toLocaleString()}</span>
                      <span>+{Number(project?.serviceChargePercent || 12.5)}% Fee</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadBoqPdfDocument(project, key);
                      }}
                      className="w-full py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-mono font-bold text-slate-200 flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3 h-3 text-amber-400" /> Download {tier.label} PDF
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
          Our COREN-certified consulting partner is currently preparing your 3-tier Bill of Quantities (Base, Standard Executive, and Exclusive). Once dispatched, you will be able to compare, download PDFs, and approve your chosen plan here.
        </div>
      )}

      {/* COMPARISON BAR */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
          <span className="text-[10px] font-mono font-bold uppercase text-slate-400">
            Your Initial Submitted Budget
          </span>
          <div className="text-lg font-extrabold font-mono text-white mt-1">
            ₦{userBudget.toLocaleString()}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/30">
          <span className="text-[10px] font-mono font-bold uppercase text-amber-300">
            Selected Tier Direct BOQ ({activeTierData?.label || 'Pending'})
          </span>
          <div className="text-lg font-extrabold font-mono text-amber-400 mt-1">
            {directCost > 0 ? `₦${directCost.toLocaleString()}` : 'Awaiting Partner 3-Tier BOQ'}
          </div>
        </div>
      </div>

      {/* QUOTE ACCEPTANCE PROMPT */}
      {project.status === 'Quotation Ready' && (
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-extrabold text-amber-950">
                Approve Selected Tier ({activeTierData?.label || 'Standard Executive'})
              </h4>
              <p className="text-xs text-amber-900 leading-relaxed mt-1">
                Direct BOQ cost is <strong>₦{directCost.toLocaleString()}</strong> +{' '}
                <strong>
                  {Number(project?.serviceChargePercent || 12.5)}% AsaMaria Supervision & Escrow Charge
                </strong>{' '}
                (Total: <strong>₦{Math.round(totalTargetCost).toLocaleString()}</strong>). Accepting locks your chosen package and unlocks escrow funding from your AsaMaria Wallet.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              onClick={() => onQuoteDecision('reject', selectedTierKey)}
              className="px-4 py-2 rounded-xl bg-white border border-rose-300 text-rose-700 text-xs font-bold hover:bg-rose-50 flex items-center gap-1.5"
            >
              <X className="w-4 h-4" /> Decline Quote
            </button>
            <button
              onClick={() => onQuoteDecision('accept', selectedTierKey)}
              className="px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-400 text-xs font-bold shadow-md flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" /> Accept {activeTierData?.label || 'Package'} & Proceed
            </button>
          </div>
        </div>
      )}

      {/* ITEMISED COST BREAKDOWN */}
      {activeBreakdown.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold">
            Selected Package Item Breakdown ({activeTierData?.label})
          </h4>
          <div className="divide-y divide-slate-800 rounded-2xl border border-slate-800 overflow-hidden bg-slate-950">
            {activeBreakdown.map((item, index) => (
              <div key={index} className="p-3.5 flex justify-between items-center gap-4 text-xs">
                <div>
                  <span className="font-medium text-slate-200 block">{item.item}</span>
                  {item.qty && (
                    <span className="text-[10px] font-mono text-slate-400">
                      Qty: {Number(item.qty).toLocaleString()} {item.unit || ''}
                      {item.unitRate ? ` @ ₦${Number(item.unitRate).toLocaleString()}` : ''}
                    </span>
                  )}
                </div>
                <span className="font-mono font-bold text-white shrink-0">
                  ₦{Number(item.cost).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FINANCIAL SUMMARY TABLE */}
      {directCost > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold">
            Financial Summary
          </h4>
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5 text-xs">
            <div className="flex justify-between text-slate-300">
              <span>Direct Material & Skilled Labor Cost</span>
              <span className="font-mono font-semibold text-white">
                ₦{directCost.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>
                AsaMaria Management & Supervision Charge (
                {Number(project?.serviceChargePercent || 12.5)}%)
              </span>
              <span className="font-mono font-semibold text-amber-400">
                ₦{Math.round(serviceFee).toLocaleString()}
              </span>
            </div>
            <div className="pt-2.5 border-t border-slate-800 flex justify-between text-sm font-bold text-white">
              <span>Total Target Project Cost</span>
              <span className="font-mono text-amber-400">
                ₦{Math.round(totalTargetCost).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ESCROW FUNDING PORTAL */}
      {(project.status === 'Accepted' ||
        project.status === 'Under Construction' ||
        project.status === 'Completed') && (
        <div className="p-5 rounded-3xl bg-slate-950 border border-slate-800 text-white space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="text-[10px] font-mono text-amber-400 font-bold uppercase tracking-wider">
                Dedicated Escrow Ledger
              </span>
              <h3 className="text-lg font-extrabold text-white flex items-center gap-2 mt-0.5">
                <Wallet className="w-5 h-5 text-amber-400" /> Virtual Escrow Account
              </h3>
            </div>

            <button
              onClick={() => setShowFundModal(true)}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-md flex items-center gap-2 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" /> Fund Escrow from Wallet
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
            <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
              <span className="text-slate-400">Total Required</span>
              <p className="text-base font-bold text-white">
                ₦{Math.round(totalTargetCost).toLocaleString()}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 space-y-1">
              <span className="text-emerald-400">Total Funded</span>
              <p className="text-base font-bold text-emerald-300">
                ₦{fundedAmount.toLocaleString()}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 space-y-1">
              <span className="text-amber-400">Outstanding Balance</span>
              <p className="text-base font-bold text-amber-300">
                ₦{Math.round(remainingBalance).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-amber-400" /> Transaction Ledger History
            </h4>

            {project.transactions && project.transactions.length > 0 ? (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {project.transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex justify-between items-center text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold text-white">{tx.id}</p>
                      <p className="text-[10px] text-slate-400">{tx.date}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-bold text-emerald-400">
                        +₦{tx.amount.toLocaleString()}
                      </p>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                        {tx.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-300 italic">
                No wallet transfers recorded yet. Click "Fund Escrow from Wallet" to fund your initial construction phase.
              </p>
            )}
          </div>
        </div>
      )}

      {/* WALLET ESCROW TRANSFER MODAL */}
      {showFundModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-5 text-white shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold flex items-center gap-2">
                <Wallet className="w-4 h-4 text-amber-400" /> Fund Escrow from AsaMaria Wallet
              </h3>
              <button
                onClick={() => setShowFundModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Available Wallet Balance:</span>
              <span className="font-bold text-emerald-400">
                ₦{Number(walletBalance || 0).toLocaleString()}
              </span>
            </div>

            <form onSubmit={handleDepositSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-300">
                  Enter Transfer Amount (₦)
                </label>
                <input
                  type="number"
                  max={Number(walletBalance || 0)}
                  placeholder="e.g. 26000000"
                  value={fundingInput}
                  onChange={(e) => setFundingInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-mono focus:border-amber-500 outline-none"
                  autoFocus
                  required
                />
                <p className="text-[11px] font-mono text-slate-400">
                  Remaining project balance: ₦{Math.round(remainingBalance).toLocaleString()}
                </p>
                {Number(fundingInput) > Number(walletBalance || 0) && (
                  <p className="text-[11px] text-rose-400 font-semibold">
                    Amount exceeds your available AsaMaria Wallet balance.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFundModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    !fundingInput ||
                    Number(fundingInput) <= 0 ||
                    Number(fundingInput) > Number(walletBalance || 0)
                  }
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold shadow-md"
                >
                  Transfer from Wallet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}