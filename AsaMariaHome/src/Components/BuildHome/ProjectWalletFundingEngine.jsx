import React, { useState } from 'react';
import { Wallet, ArrowUpRight, ShieldCheck, DollarSign, CreditCard, RefreshCw } from 'lucide-react';

export function ProjectWalletFundingEngine({ project, onFundSuccess }) {
  const [fundingAmount, setFundingAmount] = useState('');
  const [showFundModal, setShowFundModal] = useState(false);

  // Contract Math
  const directCost = Number(project.budget) || 400000000;
  const serviceFeePercent = Number(project.serviceFeePercent) || 12.5;
  const serviceChargeTotal = directCost * (serviceFeePercent / 100);
  const totalContractCost = directCost + serviceChargeTotal;

  const totalFunded = Number(project.totalFunded) || 0;
  const outstandingBalance = Math.max(0, totalContractCost - totalFunded);

  // Calculate Service Fee Deducted from current funded pool
  const feeDeductedSoFar = totalFunded * (serviceFeePercent / 100);
  const netConstructionFundAvailable = totalFunded - feeDeductedSoFar;

  const percentageFunded = Math.min(100, Math.round((totalFunded / totalContractCost) * 100));

  const handleDeposit = (e) => {
    e.preventDefault();
    const depositNum = Number(fundingAmount);
    if (!depositNum || depositNum <= 0) return alert('Enter a valid deposit amount');
    
    onFundSuccess(depositNum);
    setFundingAmount('');
    setShowFundModal(false);
  };

  return (
    <div className="space-y-6 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
      
      {/* WALLET HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            Escrow Wallet Active
          </span>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Project Funding & Outstanding Balance</h2>
          <p className="text-xs text-slate-500">Fund incrementally as work progresses. Your balance is tracked live.</p>
        </div>

        <button
          onClick={() => setShowFundModal(true)}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/20 transition-all flex items-center gap-2"
        >
          <Wallet className="w-4 h-4" /> Fund Project Wallet
        </button>
      </div>

      {/* METRIC CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        {/* TOTAL CONTRACT */}
        <div className="p-4 bg-slate-900 text-white rounded-2xl space-y-1">
          <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">Total Contract Value</span>
          <span className="text-lg font-black font-mono text-amber-400">₦{totalContractCost.toLocaleString()}</span>
          <p className="text-[10px] text-slate-400">Direct Cost + {serviceFeePercent}% Service Charge</p>
        </div>

        {/* TOTAL FUNDED */}
        <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl space-y-1 text-slate-900">
          <span className="text-[10px] font-mono uppercase text-emerald-800 font-bold block">Total Funded to Date</span>
          <span className="text-lg font-black font-mono text-emerald-600">₦{totalFunded.toLocaleString()}</span>
          <p className="text-[10px] text-emerald-800">₦{feeDeductedSoFar.toLocaleString()} auto-allocated to fee</p>
        </div>

        {/* OUTSTANDING */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1 text-slate-900">
          <span className="text-[10px] font-mono uppercase text-slate-500 font-bold block">Remaining Outstanding</span>
          <span className="text-lg font-black font-mono text-slate-800">₦{outstandingBalance.toLocaleString()}</span>
          <p className="text-[10px] text-slate-500">{100 - percentageFunded}% left to fund complete budget</p>
        </div>

      </div>

      {/* FUNDING PROGRESS BAR */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs font-mono font-bold">
          <span className="text-slate-600">Funding Completion Status</span>
          <span className="text-brand-600">{percentageFunded}% Funded</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden p-0.5 border border-slate-200">
          <div 
            className="bg-brand-600 h-full rounded-full transition-all duration-500" 
            style={{ width: `${percentageFunded}%` }}
          />
        </div>
      </div>

      {/* FUND DEPOSIT MODAL */}
      {showFundModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 text-slate-900 shadow-2xl">
            <h3 className="text-base font-bold">Top Up Project Wallet</h3>
            <p className="text-xs text-slate-500">
              Enter any amount to fund your project escrow wallet via direct bank transfer or card.
            </p>

            <form onSubmit={handleDeposit} className="space-y-4 text-xs">
              <div>
                <label className="font-bold block mb-1">Deposit Amount (₦)</label>
                <input
                  type="number"
                  placeholder="e.g. 40000000"
                  value={fundingAmount}
                  onChange={(e) => setFundingAmount(e.target.value)}
                  className="w-full p-3 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600 font-mono text-sm"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 space-y-1">
                <div className="flex justify-between">
                  <span>AsaMaria Fee Auto-Deduction ({serviceFeePercent}%):</span>
                  <span className="font-bold font-mono">
                    ₦{(Number(fundingAmount || 0) * (serviceFeePercent / 100)).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-900 font-bold border-t border-slate-200 pt-1">
                  <span>Net Allocated to Site Work:</span>
                  <span className="font-mono">
                    ₦{(Number(fundingAmount || 0) * (1 - serviceFeePercent / 100)).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFundModal(false)}
                  className="px-4 py-2 text-slate-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl font-bold shadow-md shadow-emerald-600/20"
                >
                  Confirm Escrow Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}