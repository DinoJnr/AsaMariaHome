import React, { useState, useEffect } from 'react';
import { 
  Wallet, 
  ArrowUpRight, 
  ArrowDownLeft, 
  ShieldCheck, 
  Receipt, 
  Plus, 
  History, 
  CalendarDays, 
  Home, 
  Clock, 
  Send, 
  CheckCircle2, 
  X, 
  Sparkles,
  TrendingUp,
  CreditCard,
  ChevronRight,
  Loader2,
  AlertCircle
} from 'lucide-react';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';
import { useAuth } from '../context/AuthContext';
import { 
  fetchWalletOverview, 
  topUpWalletApi, 
  withdrawWalletApi, 
  applyRefundApi 
} from '../../api/users/walletApi';

export function AsaMariaWalletPage() {
  const { refreshWalletBalance } = useAuth();
  const [activeTab, setActiveTab] = useState('transactions'); 
  const [selectedServiceFilter, setSelectedServiceFilter] = useState('ALL');
  
  // States
  const [loading, setLoading] = useState(true);
  const [walletBalance, setWalletBalance] = useState(0);
  const [pendingWithdrawal, setPendingWithdrawal] = useState(0);
  const [totalCautionFeeHeld, setTotalCautionFeeHeld] = useState(0);
  const [activeBookings, setActiveBookings] = useState([]);
  const [generalTransactions, setGeneralTransactions] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);

  // Modals & Errors
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [topUpAmount, setTopUpAmount] = useState('');
  const [selectedBank, setSelectedBank] = useState('');
  const [withdrawSuccess, setWithdrawSuccess] = useState(false);
  const [topUpSuccess, setTopUpSuccess] = useState(false);
  const [topUpError, setTopUpError] = useState('');
  const [withdrawError, setWithdrawError] = useState('');
  const [pinRequest, setPinRequest] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

 // src/Components/Users/AsaMariaWalletPage.jsx

const loadWalletData = async () => {
  try {
    setLoading(true);
    const res = await fetchWalletOverview();

    if (res.success) {
      setWalletBalance(res.data.balance || 0);
      setPendingWithdrawal(res.data.pendingWithdrawal || 0);
      setTotalCautionFeeHeld(res.data.totalCautionFeeHeld || 0);
      setActiveBookings(res.data.activeBookings || []);
      setGeneralTransactions(res.data.transactions || []);
      setBankAccounts(res.data.bankAccounts || []);

      if (res.data.bankAccounts && res.data.bankAccounts.length > 0) {
        const primary = res.data.bankAccounts.find(b => b.isPrimary) || res.data.bankAccounts[0];
        setSelectedBank(`${primary.bankName} - ${primary.accountNumber}`);
      }
    }
  } catch (error) {
    console.error('Error fetching wallet details:', error);
  } finally { // ✅ FIXED: Changed "font-medium" to "finally"
    setLoading(false);
  }
};

  useEffect(() => {
    loadWalletData();
  }, []);

  const availableBalance = Math.max(0, walletBalance - pendingWithdrawal);

  const handleApplyRefund = (bookingId) => {
    setPinRequest({
      title: 'Confirm caution refund claim',
      description: 'Enter your PIN to claim your caution fee back.',
      onConfirm: async (pin) => {
        await applyRefundApi(bookingId, pin);
        await loadWalletData();
        await refreshWalletBalance();
      },
    });
  };

  const handleTopUp = async (e) => {
    e.preventDefault();
    const amountNum = parseFloat(topUpAmount);
    if (!amountNum || amountNum <= 0) return;

    try {
      setIsSubmitting(true);
      setTopUpError('');
      const res = await topUpWalletApi(amountNum);
      if (res.success) {
        setTopUpSuccess(true);
        await refreshWalletBalance();
        setTimeout(() => {
          setTopUpSuccess(false);
          setIsTopUpModalOpen(false);
          setTopUpAmount('');
          loadWalletData();
        }, 1500);
      }
    } catch (error) {
      console.error('Top-up failed:', error);
      setTopUpError(
        error.response?.data?.message || 'Top-up failed. Please verify your connection or system logs.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWithdraw = (e) => {
    e.preventDefault();
    const amountNum = parseFloat(withdrawAmount);
    if (!amountNum || amountNum <= 0 || amountNum > availableBalance) {
      setWithdrawError(`Enter an amount up to ₦${availableBalance.toLocaleString()}.`);
      return;
    }

    if (!selectedBank) {
      setWithdrawError('Add a bank account in your profile first.');
      return;
    }

    setWithdrawError('');
    setPinRequest({
      title: 'Confirm withdrawal request',
      description: 'Enter your PIN to send this request to Finance.',
      details: [
        { label: 'Amount', value: `₦${amountNum.toLocaleString()}` },
        { label: 'Bank', value: selectedBank },
      ],
      onConfirm: async (pin) => {
        await withdrawWalletApi(amountNum, selectedBank, pin);
        setWithdrawSuccess(true);
        setTimeout(() => {
          setWithdrawSuccess(false);
          setIsWithdrawModalOpen(false);
          setWithdrawAmount('');
          loadWalletData();
          refreshWalletBalance();
        }, 1500);
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16 max-w-7xl mx-auto font-sans">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-8 rounded-3xl text-white shadow-2xl relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-400 text-xs font-medium border border-white/10 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Real Estate Escrow & Funds</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Financial Command Center</h1>
          <p className="text-slate-400 text-sm max-w-xl">
            Manage your wallet balance, property bookings, and caution fees held safely in escrow.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <button
            onClick={() => { setTopUpError(''); setIsTopUpModalOpen(true); }}
            className="flex items-center justify-center gap-2 px-5 py-3.5 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-2xl shadow-lg transition-all cursor-pointer"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            Add Funds
          </button>
          <button
            onClick={() => { setWithdrawError(''); setIsWithdrawModalOpen(true); }}
            className="flex items-center justify-center gap-2 px-5 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-2xl shadow-lg transition-all cursor-pointer"
          >
            <ArrowUpRight className="w-5 h-5 stroke-[2.5]" />
            Withdraw
          </button>
        </div>
      </div>

      {/* BALANCE CARDS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Wallet Balance */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-white rounded-3xl p-7 shadow-xl border border-slate-800 flex flex-col justify-between min-h-[220px]">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono uppercase text-slate-400">Available Balance</span>
              <span className="px-3 py-1 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold rounded-full">
                Withdrawable
              </span>
            </div>
            <div className="text-4xl font-black tracking-tight font-mono">
              ₦{availableBalance.toLocaleString()}
            </div>
            {pendingWithdrawal > 0 && (
              <p className="mt-2 text-xs text-amber-400">
                ₦{pendingWithdrawal.toLocaleString()} awaiting Finance approval
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              Ready for rentals or payouts
            </span>
            <button onClick={() => { setWithdrawError(''); setIsWithdrawModalOpen(true); }} className="text-emerald-400 font-bold hover:text-emerald-300 flex items-center gap-1 cursor-pointer">
              Cash Out <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Caution Escrow Total */}
        <div className="bg-white rounded-3xl p-7 shadow-sm border border-slate-200 flex flex-col justify-between min-h-[220px]">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono uppercase text-slate-500">Caution Fees Locked in Escrow</span>
              <div className="p-2.5 bg-amber-50 rounded-2xl text-amber-600">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
            <div className="text-4xl font-black text-slate-900 tracking-tight font-mono">
              ₦{totalCautionFeeHeld.toLocaleString()}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">{activeBookings.length} Active Escrow Bookings</span>
            <button onClick={() => setActiveTab('caution_escrow')} className="text-brand-600 font-bold hover:text-brand-700 flex items-center gap-0.5 cursor-pointer">
              View Caution Ledger <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="flex items-center gap-3 border-b border-slate-200 pb-px">
        <button
          onClick={() => setActiveTab('transactions')}
          className={`pb-4 px-2 text-sm font-bold flex items-center gap-2 border-b-2 cursor-pointer ${
            activeTab === 'transactions' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-400'
          }`}
        >
          <History className="w-4 h-4" />
          General Transactions
        </button>
        <button
          onClick={() => setActiveTab('caution_escrow')}
          className={`pb-4 px-2 text-sm font-bold flex items-center gap-2 border-b-2 cursor-pointer ${
            activeTab === 'caution_escrow' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-400'
          }`}
        >
          <Receipt className="w-4 h-4" />
          Caution Escrow Ledger & Refunds
        </button>
      </div>

      {/* ESCROW TAB */}
      {activeTab === 'caution_escrow' && (
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">Property Caution Fee Escrows</h3>
              <p className="text-xs text-slate-500 mt-0.5">Caution deposits are returned post-inspection.</p>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-200/60 p-1 rounded-2xl">
              {['ALL', 'House Rental', 'Short-Let'].map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedServiceFilter(type)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    selectedServiceFilter === type ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {activeBookings.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm">No active caution escrows.</div>
            ) : (
              activeBookings
                .filter((b) => selectedServiceFilter === 'ALL' || b.category === selectedServiceFilter)
                .map((booking) => {
                  const Icon = booking.category === 'House Rental' ? Home : CalendarDays;

                  return (
                    <div key={booking._id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0 border border-amber-500/20">
                          <Icon className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-bold">
                              {booking.category}
                            </span>
                            <span className="text-xs font-mono text-slate-400">{booking.id}</span>
                          </div>
                          <h4 className="font-extrabold text-slate-900 text-base mt-1">{booking.title}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">{booking.period}</p>
                          <p className="text-[11px] text-amber-700 font-medium mt-1">• Inspection Window: {booking.refundWindow}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-6 pt-2 md:pt-0 border-t md:border-t-0">
                        <div className="text-left md:text-right">
                          <p className="text-[10px] text-slate-400 uppercase font-mono">Caution Amount</p>
                          <p className="font-mono font-black text-slate-900 text-lg">₦{booking.cautionFee.toLocaleString()}</p>
                        </div>

                        {booking.canApplyRefund ? (
                          <button
                            onClick={() => handleApplyRefund(booking.id)}
                            className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" /> Apply for Refund
                          </button>
                        ) : booking.isPending ? (
                          <span className="bg-amber-100 text-amber-800 px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2">
                            <Clock className="w-4 h-4 text-amber-600 animate-spin" /> Inspection Pending
                          </span>
                        ) : (
                          <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-semibold">
                            {booking.status}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}

      {/* TRANSACTIONS TAB */}
      {activeTab === 'transactions' && (
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm divide-y divide-slate-100">
          {generalTransactions.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">No transaction history.</div>
          ) : (
            generalTransactions.map((tx) => (
              <div key={tx.txRef || tx._id} className="p-5 sm:p-6 flex items-center justify-between hover:bg-slate-50/60 transition-colors">
                <div className="flex items-center gap-4">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      tx.type === 'credit' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    {tx.type === 'credit' ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className="font-extrabold text-slate-900 text-sm">{tx.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{tx.category} • {new Date(tx.createdAt || Date.now()).toLocaleDateString()}</p>
                  </div>
                </div>

                <div className="text-right">
                  <p className={`font-mono font-black text-base ${tx.type === 'credit' ? 'text-emerald-600' : 'text-slate-900'}`}>
                    {tx.type === 'credit' ? '+' : ''}₦{Math.abs(tx.amount).toLocaleString()}
                  </p>
                  <span className="inline-block text-[10px] text-slate-400 font-semibold uppercase font-mono">{tx.status}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TOP UP MODAL */}
      {isTopUpModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl relative">
            <button onClick={() => setIsTopUpModalOpen(false)} className="absolute top-5 right-5 p-2 text-slate-500 cursor-pointer">
              <X className="w-4 h-4" />
            </button>

            {topUpSuccess ? (
              <div className="py-10 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h3 className="text-2xl font-black text-slate-900">Wallet Funded!</h3>
              </div>
            ) : (
              <form onSubmit={handleTopUp} className="space-y-5">
                <h3 className="text-xl font-black text-slate-900">Fund Wallet</h3>

                {topUpError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{topUpError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Amount (₦)</label>
                  <input
                    type="number"
                    required
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-2xl border font-mono text-xl font-black"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 bg-brand-600 hover:bg-brand-500 text-white font-black rounded-2xl text-sm flex items-center justify-center cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Confirm Top-Up'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* WITHDRAWAL MODAL */}
      {isWithdrawModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl relative">
            <button onClick={() => setIsWithdrawModalOpen(false)} className="absolute top-5 right-5 p-2 text-slate-500 cursor-pointer">
              <X className="w-4 h-4" />
            </button>

            {withdrawSuccess ? (
              <div className="py-10 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h3 className="text-2xl font-black text-slate-900">Sent to Finance for Approval</h3>
              </div>
            ) : (
              <form onSubmit={handleWithdraw} className="space-y-5">
                <h3 className="text-xl font-black text-slate-900">Withdraw Funds</h3>

                {withdrawError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{withdrawError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Amount (₦)</label>
                  <input
                    type="number"
                    required
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-2xl border font-mono text-xl font-black"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Select Bank Account</label>
                  <select
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-2xl border text-sm font-medium bg-slate-50"
                  >
                    {bankAccounts.length === 0 ? (
                      <option value="">No linked bank accounts</option>
                    ) : (
                      bankAccounts.map((b) => (
                        <option key={b._id} value={`${b.bankName} - ${b.accountNumber}`}>
                          {b.bankName} — {b.accountNumber} ({b.accountName})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-2xl text-sm flex items-center justify-center cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Confirm Withdrawal'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
      <TransactionPinModal open={!!pinRequest} onClose={() => setPinRequest(null)} {...pinRequest} />
    </div>
  );
}