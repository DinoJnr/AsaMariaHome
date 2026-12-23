import React, { useState, useEffect, useMemo } from 'react';
import {
  Wallet,
  TrendingUp,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  Download,
  Search,
  CreditCard,
  Sparkles,
  X,
  Building2,
  AlertCircle,
  MapPin,
  Filter,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { fetchAgentWalletApi, requestAgentWithdrawalApi } from '../../api/agent/agentWalletApi';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';

export function AsaMariaCommissionEarnings() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('This Month');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutError, setPayoutError] = useState('');

  // State populated from Backend API
  const [balances, setBalances] = useState({
    availableBalance: 0,
    pendingBalance: 0,
    totalRevenue: 0,
  });
  const [bankAccounts, setBankAccounts] = useState([]);
  const [selectedBankId, setSelectedBankId] = useState('');
  const [pinRequest, setPinRequest] = useState(null); // config for the shared PIN modal
  const [notice, setNotice] = useState('');
  const [transactions, setTransactions] = useState([]);

  // Net withdrawable balance after subtracting pending Finance requests
  const withdrawableBalance = Math.max(
    0,
    (balances.availableBalance || 0) - (balances.pendingBalance || 0)
  );

  // Fetch Wallet Data from API using API module
  const fetchWalletData = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchAgentWalletApi();

      setBalances(result.data.balances);
      const banks = result.data.bankAccounts || (result.data.primaryBank ? [result.data.primaryBank] : []);
      setBankAccounts(banks);
      const preferred = banks.find((b) => b.isPrimary) || banks[0];
      setSelectedBankId(preferred ? String(preferred._id) : '');
      setTransactions(result.data.transactions);
    } catch (err) {
      setError(err.message || 'Error connecting to server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWalletData();
  }, []);

  // Filtered Transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter((txn) => {
      const matchesSearch =
        (txn.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (txn.clientName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (txn.txRef || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (txn.location || '').toLowerCase().includes(searchTerm.toLowerCase());

      if (!matchesSearch) return false;

      if (selectedCategory !== 'All' && txn.category !== selectedCategory) {
        return false;
      }

      const txnDate = new Date(txn.createdAt || txn.date);
      const now = new Date();

      if (selectedPeriod === 'This Month') {
        return txnDate.getMonth() === now.getMonth() && txnDate.getFullYear() === now.getFullYear();
      } else if (selectedPeriod === 'Last Quarter') {
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(now.getMonth() - 3);
        return txnDate >= threeMonthsAgo && txnDate <= now;
      }
      return true;
    });
  }, [transactions, searchTerm, selectedPeriod, selectedCategory]);

  const getCategoryBadge = (category) => {
    switch (category) {
      case 'Inspection Fee':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'Transport Allowance':
      case 'Field Logistics Fee':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'Bank Withdrawal':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'Sale Commission':
      case 'Rental Lease Fee':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  const handleExportCSV = () => {
    const headers = ['Transaction Ref,Title,Category,Amount,Type,Status,Location,Date\n'];
    const rows = filteredTransactions.map(
      (t) =>
        `"${t.txRef || t._id}","${t.title}","${t.category}","₦${(t.amount || 0).toLocaleString()}","${t.type}","${t.status}","${t.location || ''}","${new Date(t.createdAt).toLocaleDateString('en-GB')}"`
    );
    const blob = new Blob([...headers, rows.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Agent_Wallet_Statement_${selectedPeriod.replace(/\s+/g, '_')}.csv`;
    a.click();
  };

  const handleRequestPayout = (e) => {
    e.preventDefault();
    const amountNum = parseFloat(payoutAmount);

    if (isNaN(amountNum) || amountNum <= 0) {
      setPayoutError('Please enter a valid withdrawal amount.');
      return;
    }

    if (amountNum > withdrawableBalance) {
      setPayoutError(
        `Payout amount exceeds withdrawable balance (₦${withdrawableBalance.toLocaleString()}).`
      );
      return;
    }

    const bank = bankAccounts.find((b) => String(b._id) === selectedBankId);
    if (!bank) {
      setPayoutError('Choose the bank account that should receive this payout.');
      return;
    }

    setPayoutError('');
    setPinRequest({
      title: 'Confirm withdrawal request',
      description: 'Enter your PIN to send this request to Finance.',
      details: [
        { label: 'Amount', value: `₦${amountNum.toLocaleString()}` },
        { label: 'Bank', value: bank.bankName },
        { label: 'Account', value: `•••• ${String(bank.accountNumber).slice(-4)}` },
        { label: 'Name', value: bank.accountName },
      ],
      onConfirm: async (pin) => {
        const result = await requestAgentWithdrawalApi(amountNum, bank._id, pin);

        setBalances({
          availableBalance: result.data.availableBalance,
          pendingBalance: result.data.pendingBalance,
          totalRevenue: result.data.totalRevenue,
        });
        setTransactions((prev) => [result.data.newTransaction, ...prev]);
        setIsPayoutModalOpen(false);
        setPayoutAmount('');
        setNotice(
          'Withdrawal request sent to Finance. Your balance updates once Finance confirms payment.'
        );
      },
    });
  };

  const handleQuickAmount = (percentage) => {
    const calculated = Math.floor(withdrawableBalance * percentage);
    setPayoutAmount(String(calculated));
    setPayoutError('');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
        <p className="text-xs text-slate-400 font-mono">Loading agent wallet data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div className="flex items-start justify-between gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-medium text-emerald-300">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss" className="text-emerald-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Wallet className="w-7 h-7 text-emerald-400" />
            <span>Agent Wallet & Revenue</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Track commissions, field allowances, inspection fees, and submit withdrawal requests to Finance.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchWalletData}
            className="p-2.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 rounded-xl transition-all"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="py-2.5 px-3.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4 text-slate-400" />
            <span className="hidden sm:inline">Export Statement</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPayoutError('');
              setIsPayoutModalOpen(true);
            }}
            className="py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-bold rounded-xl text-xs sm:text-sm shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
            <span>Request Withdrawal</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* AVAILABLE BALANCE */}
        <div className="bg-slate-900/90 p-5 rounded-2xl border border-emerald-500/30 space-y-3 relative overflow-hidden shadow-lg shadow-emerald-950/10">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase tracking-wider">
            <span>Available Balance</span>
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
              <Wallet className="w-4 h-4 text-emerald-400" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono tracking-tight">
            ₦{balances.availableBalance.toLocaleString()}
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Withdrawable now: ₦{withdrawableBalance.toLocaleString()}</span>
          </div>
        </div>

        {/* PENDING BALANCE */}
        <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase tracking-wider">
            <span>Pending Balance</span>
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl">
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-amber-400 font-mono tracking-tight">
            ₦{balances.pendingBalance.toLocaleString()}
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Awaiting Finance Dashboard confirmation</span>
          </div>
        </div>

        {/* TOTAL REVENUE */}
        <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase tracking-wider">
            <span>Total Paid Out</span>
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl">
              <TrendingUp className="w-4 h-4 text-amber-400" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight">
            ₦{balances.totalRevenue.toLocaleString()}
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-amber-400 font-medium">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Confirmed Finance settlements</span>
          </div>
        </div>
      </div>

      {/* CONTROLS BAR */}
      <div className="flex flex-col lg:flex-row items-center justify-between gap-4 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search description, location, TXN ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50 transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="flex items-center gap-1 bg-slate-950 p-1 border border-slate-800 rounded-xl text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-500 ml-2" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-transparent text-slate-300 text-xs font-medium focus:outline-none pr-2 py-1 cursor-pointer"
            >
              <option value="All" className="bg-slate-900 text-slate-200">
                All Categories
              </option>
              <option value="Inspection Fee" className="bg-slate-900 text-slate-200">
                Inspection Fee
              </option>
              <option value="Transport Allowance" className="bg-slate-900 text-slate-200">
                Transport Allowance
              </option>
              <option value="Sale Commission" className="bg-slate-900 text-slate-200">
                Sale Commission
              </option>
              <option value="Rental Lease Fee" className="bg-slate-900 text-slate-200">
                Rental Lease Fee
              </option>
              <option value="Bank Withdrawal" className="bg-slate-900 text-slate-200">
                Bank Withdrawal
              </option>
            </select>
          </div>

          <div className="flex items-center gap-1">
            {['This Month', 'Last Quarter', 'All Time'].map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setSelectedPeriod(period)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${
                  selectedPeriod === period
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800/80'
                }`}
              >
                {period}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* TRANSACTIONS TABLE */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
              <tr>
                <th className="p-4">Ref ID</th>
                <th className="p-4">Description & Location</th>
                <th className="p-4">Category</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTransactions.length > 0 ? (
                filteredTransactions.map((txn) => (
                  <tr key={txn._id || txn.txRef} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4 font-mono font-bold text-slate-200">
                      {txn.txRef || 'TXN-N/A'}
                    </td>
                    <td className="p-4">
                      <p className="font-bold text-white">{txn.title}</p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                        <span>{txn.location || 'N/A'}</span>
                        {txn.clientName && (
                          <span className="ml-1 text-slate-500">• Client: {txn.clientName}</span>
                        )}
                      </p>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase border ${getCategoryBadge(
                          txn.category
                        )}`}
                      >
                        {txn.category}
                      </span>
                    </td>
                    <td className="p-4 font-mono font-bold text-sm">
                      <span className={txn.type === 'debit' ? 'text-rose-400' : 'text-emerald-400'}>
                        {txn.type === 'debit' ? '-' : '+'}₦{(txn.amount || 0).toLocaleString()}
                      </span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase inline-flex items-center gap-1 ${
                          txn.status === 'Completed'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : txn.status === 'Failed'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            txn.status === 'Completed'
                              ? 'bg-emerald-400'
                              : txn.status === 'Failed'
                              ? 'bg-rose-400'
                              : 'bg-amber-400'
                          }`}
                        />
                        {txn.status === 'Pending' ? 'Awaiting Finance Approval' : txn.status}
                      </span>
                    </td>
                    <td className="p-4 text-right font-mono text-slate-400">
                      {new Date(txn.createdAt || txn.date).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500 text-xs">
                    No transactions found for the selected filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* WITHDRAWAL PERMISSION MODAL */}
      {isPayoutModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-6 space-y-5 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                  <CreditCard className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-100">Request Withdrawal Permission</h2>
                  <p className="text-[11px] text-slate-400">
                    Sent to Finance Dashboard for confirmation & payout
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPayoutModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white bg-slate-800/80 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRequestPayout} className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-slate-500 font-bold">
                    Pay to
                  </span>
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                </div>

                {bankAccounts.length === 0 ? (
                  <p className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-amber-400 font-medium leading-relaxed">
                    No bank account linked yet. Add one in your profile under Escrow Settlement Payouts, then come back to request a payout.
                  </p>
                ) : (
                  <div role="radiogroup" aria-label="Bank account" className="space-y-2 max-h-48 overflow-y-auto">
                    {bankAccounts.map((acc) => {
                      const selected = selectedBankId === String(acc._id);
                      return (
                        <button
                          key={acc._id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => {
                            setSelectedBankId(String(acc._id));
                            setPayoutError('');
                          }}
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

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-300">
                    Amount to Request (₦)
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Withdrawable: ₦{withdrawableBalance.toLocaleString()}
                  </span>
                </div>

                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-emerald-400 text-xs">
                    ₦
                  </span>
                  <input
                    type="number"
                    placeholder="e.g. 250000"
                    value={payoutAmount}
                    onChange={(e) => {
                      setPayoutAmount(e.target.value);
                      setPayoutError('');
                    }}
                    className="w-full pl-8 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                    required
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleQuickAmount(0.25)}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 font-mono rounded-lg transition-colors"
                  >
                    25%
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAmount(0.5)}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 font-mono rounded-lg transition-colors"
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAmount(1.0)}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-[10px] text-emerald-400 font-mono rounded-lg font-bold transition-colors"
                  >
                    MAX
                  </button>
                </div>

                {payoutError && (
                  <p className="text-[11px] text-rose-400 flex items-center gap-1 pt-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{payoutError}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPayoutModalOpen(false)}
                  className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={withdrawableBalance <= 0 || bankAccounts.length === 0}
                  className="py-2 px-5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2"
                >
                  <span>Continue</span>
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