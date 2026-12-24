import React, { useState, useEffect } from 'react';
import {
  Wallet,
  Clock,
  CheckCircle2,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  Building2,
  AlertCircle,
  X,
  History,
  ShieldCheck,
} from 'lucide-react';
import {
  getWorkerPortalOverviewApi,
  workerRequestWithdrawalApi,
} from '../../api/maintenance/maintenance.api';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';

export function ArtisanWalletDashboard() {
  const [balances, setBalances] = useState({
    available: 0,
    pendingWorkmanship: 0,
    totalEarned: 0,
    completedJobsCount: 0,
  });

  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [bankAccounts, setBankAccounts] = useState([]);
  const [selectedBankId, setSelectedBankId] = useState('');
  const [pinRequest, setPinRequest] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadWallet = async () => {
    try {
      setLoading(true);
      const res = await getWorkerPortalOverviewApi();
      const w = res.wallet || {};
      const worker = res.worker || {};
      const jobs = res.jobs || [];
      const payoutReqs = res.payoutRequests || [];

      const totalWorkmanshipEarned = jobs
        .filter((j) => j.status === 'COMPLETED_AND_PAID')
        .reduce((sum, j) => sum + Number(j.netWorkmanship || 0), 0);

      setBalances({
        available: Number(w.availableBalance || 0),
        pendingWorkmanship: Number(w.pendingWorkmanship || 0),
        totalEarned: Math.max(totalWorkmanshipEarned, Number(w.totalEarned || 0)),
        completedJobsCount: w.completedJobsCount || 0,
      });

      const savedBanks =
        Array.isArray(worker.bankAccounts) && worker.bankAccounts.length > 0
          ? worker.bankAccounts
          : w.bankName && w.accountNumber
          ? [
              {
                _id: 'primary-wallet-bank',
                bankName: w.bankName,
                accountNumber: w.accountNumber,
                accountName: w.accountName || worker.name || '',
                isPrimary: true,
              },
            ]
          : [];

      setBankAccounts(savedBanks);
      const preferred = savedBanks.find((b) => b.isPrimary) || savedBanks[0];
      setSelectedBankId(preferred ? String(preferred._id) : '');

      const payouts = jobs
        .filter((j) => (j.netWorkmanship || 0) > 0)
        .map((j) => ({
          id: j.ticketId,
          type: 'payout',
          title: j.issueCategory,
          jobId: j.jobId,
          amount: j.netWorkmanship,
          status: j.status === 'COMPLETED_AND_PAID' ? 'Completed' : 'Pending Confirmation',
          date: new Date(j.updatedAt).toLocaleDateString(),
        }));

      const withdrawals = payoutReqs
        .filter((p) => p.feeType === 'Artisan Wallet Withdrawal')
        .map((p) => ({
          id: p.requestId,
          type: 'withdrawal',
          title: `Withdrawal (${p.bankName})`,
          jobId: '-',
          amount: p.payableAmount,
          status: p.stage === 'PAID' ? 'Completed' : 'Processing',
          date: new Date(p.createdAt).toLocaleDateString(),
        }));

      setTransactions([...withdrawals, ...payouts]);
    } catch (err) {
      console.error('Failed to load artisan wallet:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const handleWithdrawSubmit = (e) => {
    e.preventDefault();
    const amountNum = parseFloat(withdrawAmount);

    if (!amountNum || amountNum <= 0 || amountNum > balances.available) {
      alert('Please enter a valid amount within your available balance.');
      return;
    }

    const selectedBank = bankAccounts.find((b) => String(b._id) === selectedBankId);
    if (!selectedBank) {
      alert('Please select a settlement bank account.');
      return;
    }

    setPinRequest({
      title: 'Confirm withdrawal request',
      description: 'Enter your 4-digit transaction PIN to send this request to Finance.',
      details: [
        { label: 'Amount', value: `₦${amountNum.toLocaleString()}` },
        { label: 'Bank', value: selectedBank.bankName },
        { label: 'Account', value: `•••• ${String(selectedBank.accountNumber).slice(-4)}` },
        { label: 'Name', value: selectedBank.accountName },
      ],
      onConfirm: async (pin) => {
        await workerRequestWithdrawalApi({
          amount: amountNum,
          bankName: selectedBank.bankName,
          accountNumber: selectedBank.accountNumber,
          accountName: selectedBank.accountName,
          pin,
        });
        setIsWithdrawOpen(false);
        setWithdrawAmount('');
        await loadWallet();
      },
    });
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-16 text-slate-100">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Earnings & Financial Wallet
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Track payouts, pending approvals, and manage bank withdrawals.
          </p>
        </div>
        <button
          onClick={() => setIsWithdrawOpen(true)}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all"
        >
          <ArrowUpRight className="w-4 h-4" />
          <span>Withdraw Funds</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-gradient-to-br from-slate-900 to-slate-950 border border-emerald-500/30 rounded-2xl relative overflow-hidden shadow-xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider">
              Available Balance
            </span>
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-400 font-mono">
            ₦{balances.available.toLocaleString()}
          </p>
          <span className="text-[10px] text-slate-500 mt-2 block">Ready for bank transfer</span>
        </div>

        <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl relative overflow-hidden shadow-xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider">
              Pending Workmanship
            </span>
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-400 font-mono">
            ₦{balances.pendingWorkmanship.toLocaleString()}
          </p>
          <span className="text-[10px] text-slate-500 mt-2 block">
            Awaiting admin/client confirmation
          </span>
        </div>

        <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl relative overflow-hidden shadow-xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider">
              Total Earned
            </span>
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-white font-mono">
            ₦{balances.totalEarned.toLocaleString()}
          </p>
          <span className="text-[10px] text-slate-500 mt-2 block">Lifetime net earnings</span>
        </div>

        <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl relative overflow-hidden shadow-xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider">
              Jobs Completed
            </span>
            <div className="p-2 bg-purple-500/10 border border-purple-500/20 rounded-xl text-purple-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-white font-mono">
            {balances.completedJobsCount}
          </p>
          <span className="text-[10px] text-slate-500 mt-2 block">
            Successfully delivered directives
          </span>
        </div>
      </div>

      {balances.pendingWorkmanship > 0 && (
        <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-2xl flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-bold text-amber-400">Workmanship Funds Pending Confirmation</p>
            <p className="text-slate-400 mt-0.5">
              Once the job inspection/delivery is verified on our end, your pending workmanship fee of{' '}
              <span className="font-mono font-bold text-white">
                ₦{balances.pendingWorkmanship.toLocaleString()}
              </span>{' '}
              will move straight to your available balance.
            </p>
          </div>
        </div>
      )}

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white">Transaction Breakdown</h2>
          </div>
          <span className="text-[10px] font-mono text-slate-500 uppercase">Real-Time Ledger</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-slate-400">
            Loading wallet transactions...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500 font-mono text-[10px] uppercase">
                  <th className="pb-3 font-bold">Transaction / Job</th>
                  <th className="pb-3 font-bold">Type</th>
                  <th className="pb-3 font-bold">Date</th>
                  <th className="pb-3 font-bold">Status</th>
                  <th className="pb-3 font-bold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {transactions.map((txn) => {
                  const isPayout = txn.type === 'payout';
                  return (
                    <tr key={txn.id} className="hover:bg-slate-950/40 transition-colors">
                      <td className="py-3.5">
                        <div className="font-bold text-white">{txn.title}</div>
                        <div className="text-[10px] font-mono text-slate-500">
                          {txn.id} {txn.jobId !== '-' && `• ${txn.jobId}`}
                        </div>
                      </td>
                      <td className="py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold ${
                            isPayout ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {isPayout ? (
                            <ArrowDownLeft className="w-3 h-3" />
                          ) : (
                            <ArrowUpRight className="w-3 h-3" />
                          )}
                          {isPayout ? 'Workmanship' : 'Withdrawal'}
                        </span>
                      </td>
                      <td className="py-3.5 text-slate-400 font-mono text-[11px]">{txn.date}</td>
                      <td className="py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold border uppercase ${
                            txn.status === 'Completed'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : txn.status === 'Processing'
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          }`}
                        >
                          {txn.status}
                        </span>
                      </td>
                      <td
                        className={`py-3.5 text-right font-mono font-black ${
                          isPayout ? 'text-emerald-400' : 'text-slate-200'
                        }`}
                      >
                        {isPayout ? '+' : '-'}₦{txn.amount.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isWithdrawOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative space-y-5 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Bank Withdrawal</h3>
              </div>
              <button
                onClick={() => setIsWithdrawOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleWithdrawSubmit} className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                    Pay to
                  </span>
                  <Building2 className="w-3.5 h-3.5 text-slate-500" />
                </div>

                {bankAccounts.length === 0 ? (
                  <p className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-amber-400 font-medium leading-relaxed">
                    No bank account linked yet. Add one in your profile under Settlement Accounts, then come back to withdraw.
                  </p>
                ) : (
                  <div
                    role="radiogroup"
                    aria-label="Settlement bank account"
                    className="space-y-2 max-h-48 overflow-y-auto"
                  >
                    {bankAccounts.map((acc) => {
                      const selected = selectedBankId === String(acc._id);
                      return (
                        <button
                          key={acc._id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setSelectedBankId(String(acc._id))}
                          className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                            selected
                              ? 'bg-emerald-500/10 border-emerald-500/40'
                              : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-200 flex items-center gap-2">
                              <span>
                                {acc.bankName} •••• {String(acc.accountNumber).slice(-4)}
                              </span>
                              {acc.isPrimary && (
                                <span className="px-1.5 py-0.5 rounded-md bg-slate-800 text-[10px] font-semibold text-slate-300">
                                  Primary
                                </span>
                              )}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">{acc.accountName}</p>
                          </div>
                          <span
                            className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                              selected ? 'border-emerald-400' : 'border-slate-600'
                            }`}
                          >
                            {selected && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[10px] font-mono text-slate-400 uppercase font-bold">
                    Withdrawal Amount (₦)
                  </label>
                  <span className="text-[10px] font-mono text-emerald-400">
                    Max: ₦{balances.available.toLocaleString()}
                  </span>
                </div>
                <input
                  type="number"
                  required
                  placeholder="e.g. 20000"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl text-[11px] text-slate-400 space-y-1">
                <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Processing Timeline</span>
                </div>
                <p>
                  Withdrawals are queued into AsaMaria Finance for direct bank settlement.
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsWithdrawOpen(false)}
                  className="flex-1 py-2.5 bg-slate-950 text-slate-400 font-bold text-xs rounded-xl border border-slate-800 hover:text-white transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bankAccounts.length === 0 || balances.available <= 0}
                  className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all"
                >
                  Confirm Withdrawal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <TransactionPinModal
        variant="dark"
        open={!!pinRequest}
        onClose={() => setPinRequest(null)}
        {...pinRequest}
      />
    </div>
  );
}