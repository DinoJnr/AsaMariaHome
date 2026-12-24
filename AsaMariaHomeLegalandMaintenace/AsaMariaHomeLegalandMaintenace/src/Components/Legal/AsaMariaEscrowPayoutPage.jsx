import React, { useState, useEffect } from 'react';
import {
  Wallet,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Scale,
  Search,
  X,
  Landmark,
  Briefcase,
  ShieldCheck,
  FileText,
  Loader2,
  Building2,
} from 'lucide-react';
import { getLegalPayoutOverviewApi, requestLegalWithdrawalApi } from '../../api/legal/Assignlegalapi';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';

export function AsaMariaEscrowPayoutPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  // Withdrawal Form State
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [bankAccounts, setBankAccounts] = useState([]);
  const [selectedBankId, setSelectedBankId] = useState('');
  const [pinRequest, setPinRequest] = useState(null);
  const [requestSubmitted, setRequestSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [availableBalanceRaw, setAvailableBalanceRaw] = useState(0);

  const [metrics, setMetrics] = useState({
    availableForWithdrawal: '₦0',
    pendingAdminApproval: '₦0',
    totalWithdrawn: '₦0',
    completedLegalJobs: 0,
    activeEscrowJobs: 0,
  });

  const [legalJobs, setLegalJobs] = useState([]);
  const [payoutRequests, setPayoutRequests] = useState([]);

  const loadData = async () => {
    try {
      setLoading(true);
      setPageError('');
      const res = await getLegalPayoutOverviewApi();
      const data = res.data?.data || res.data;

      if (data) {
        setMetrics(data.metrics || metrics);
        setAvailableBalanceRaw(data.metrics?.availableForWithdrawalRaw || 0);
        setLegalJobs(data.legalJobs || []);
        setPayoutRequests(data.payoutRequests || []);

        const savedBanks = data.bankAccounts || [];
        setBankAccounts(savedBanks);
        const preferred = savedBanks.find((b) => b.isPrimary) || savedBanks[0];
        setSelectedBankId(preferred ? String(preferred._id) : '');
      }
    } catch (err) {
      setPageError(err?.response?.data?.message || 'Could not fetch payout overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredJobs = legalJobs.filter(
    (job) =>
      (job.caseTitle || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (job.clientName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (job.jobId || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleWithdrawRequestSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    const numericAmount = parseFloat(withdrawAmount);

    if (!numericAmount || numericAmount <= 0) {
      setErrorMsg('Please enter a valid withdrawal amount.');
      return;
    }

    if (numericAmount > availableBalanceRaw) {
      setErrorMsg(
        `Cannot request more than available balance (₦${availableBalanceRaw.toLocaleString('en-NG')}).`
      );
      return;
    }

    const selectedBank = bankAccounts.find((b) => String(b._id) === selectedBankId);
    if (!selectedBank) {
      setErrorMsg('Please select a receiving settlement bank account.');
      return;
    }

    setPinRequest({
      title: 'Confirm legal payout request',
      description: 'Enter your 4-digit transaction PIN to route this request to Finance.',
      details: [
        { label: 'Amount', value: `₦${numericAmount.toLocaleString('en-NG')}` },
        { label: 'Bank', value: selectedBank.bankName },
        { label: 'Account', value: `•••• ${String(selectedBank.accountNumber).slice(-4)}` },
        { label: 'Name', value: selectedBank.accountName },
      ],
      onConfirm: async (pin) => {
        await requestLegalWithdrawalApi({
          amount: numericAmount,
          bankName: selectedBank.bankName,
          accountNumber: selectedBank.accountNumber,
          accountName: selectedBank.accountName,
          pin,
        });

        setRequestSubmitted(true);
        await loadData();

        setTimeout(() => {
          setRequestSubmitted(false);
          setShowWithdrawModal(false);
          setWithdrawAmount('');
          setErrorMsg('');
        }, 2000);
      },
    });
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center items-center">
        <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans text-slate-100">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Legal Partner Payout Portal
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
              <Scale className="w-3 h-3" /> Legal Retainers & Interest
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Request payouts for completed legal engagements. Admin finance authorization is required for disbursements.
          </p>
        </div>

        {/* NAVIGATION TABS */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-1 rounded-2xl">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'overview'
                ? 'bg-gradient-to-r from-amber-600 to-amber-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Earnings & Jobs</span>
          </button>

          <button
            onClick={() => setActiveTab('payout_requests')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'payout_requests'
                ? 'bg-gradient-to-r from-amber-600 to-amber-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Withdrawal Status</span>
          </button>
        </div>
      </div>

      {pageError && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center justify-between">
          <span>{pageError}</span>
          <button onClick={loadData} className="underline font-semibold">
            Retry
          </button>
        </div>
      )}

      {/* METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-slate-900 to-amber-950/40 border border-amber-500/30 p-4 rounded-2xl space-y-3 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase font-bold text-amber-400/90 tracking-wider">
              Available for Withdrawal
            </span>
            <Wallet className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <p className="text-2xl font-black font-mono text-amber-400">
              {metrics.availableForWithdrawal}
            </p>
            <span className="text-[10px] text-slate-400">From completed legal jobs</span>
          </div>
          <button
            onClick={() => {
              setErrorMsg('');
              setShowWithdrawModal(true);
            }}
            className="w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/10"
          >
            <ArrowUpRight className="w-4 h-4" /> Request Payout
          </button>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl space-y-1">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
              Awaiting Finance Approval
            </span>
            <Clock className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-extrabold font-mono text-sky-400">
            {metrics.pendingAdminApproval}
          </p>
          <span className="text-[10px] text-slate-400">Processing in Finance Portal</span>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl space-y-1">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
              Total Disbursed
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-extrabold font-mono text-emerald-400">
            {metrics.totalWithdrawn}
          </p>
          <span className="text-[10px] text-slate-400">Paid out to bank account</span>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl space-y-1">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
              Completed Jobs
            </span>
            <Briefcase className="w-4 h-4 text-teal-400" />
          </div>
          <p className="text-2xl font-extrabold font-mono text-teal-400">
            {metrics.completedLegalJobs}
          </p>
          <span className="text-[10px] text-slate-400">
            {metrics.activeEscrowJobs} jobs currently active
          </span>
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-400" /> Legal Engagements & Interest Breakdown
            </h3>
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search job ID, client, or title..."
                className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {filteredJobs.length > 0 ? (
              filteredJobs.map((job) => (
                <div
                  key={job.jobId}
                  className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold text-amber-400">
                        {job.jobId}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                          job.jobStatus === 'COMPLETED'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {job.jobStatus === 'COMPLETED' ? 'JOB COMPLETED' : 'IN PROGRESS'}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white">{job.caseTitle}</h4>
                    <p className="text-xs text-slate-400">
                      Client: {job.clientName} • Term/Date:{' '}
                      <span className="text-slate-300">{job.completionDate}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-6 self-end md:self-center">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 uppercase block">
                        Earned Fee / Interest
                      </span>
                      <span className="text-sm font-extrabold font-mono text-amber-400">
                        {job.legalFeeInterest}
                      </span>
                    </div>

                    <div className="text-right border-l border-slate-800 pl-4">
                      <span className="text-[10px] text-slate-500 uppercase block">
                        Withdrawal Availability
                      </span>
                      {job.payoutStatus === 'AVAILABLE' && (
                        <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Ready for Request
                        </span>
                      )}
                      {job.payoutStatus === 'LOCKED' && (
                        <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" /> Locked (Job Active)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-slate-500 text-xs bg-slate-900/40 rounded-2xl border border-slate-800">
                No legal engagements found.
              </div>
            )}
          </div>
        </div>
      )}

      {/* PAYOUT REQUESTS TAB */}
      {activeTab === 'payout_requests' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Withdrawal & Finance Approval Logs</h3>
              <p className="text-xs text-slate-400">
                Track requested withdrawals routed to the internal finance portal for payment authorization.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {payoutRequests.length > 0 ? (
              payoutRequests.map((req) => (
                <div
                  key={req.requestId}
                  className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2.5 rounded-xl border ${
                        req.status === 'APPROVED_PAID'
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                          : 'bg-sky-500/10 border-sky-500/20 text-sky-400'
                      }`}
                    >
                      <Landmark className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{req.requestId}</span>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                            req.status === 'APPROVED_PAID'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                          }`}
                        >
                          {req.status === 'APPROVED_PAID'
                            ? 'AUTHORIZED & PAID'
                            : 'AWAITING FINANCE AUTHORIZATION'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">Destination: {req.bankDetails}</p>
                      <span className="text-[10px] text-slate-500">{req.note}</span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-sm font-extrabold font-mono text-amber-400 block">
                      {req.amount}
                    </span>
                    <span className="text-[10px] text-slate-500">{req.requestedDate}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 text-center py-6">
                No withdrawal requests recorded yet.
              </p>
            )}
          </div>
        </div>
      )}

      {/* WITHDRAWAL MODAL */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Landmark className="w-4 h-4 text-amber-400" /> Request Interest Payout
              </h3>
              <button
                onClick={() => setShowWithdrawModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {requestSubmitted ? (
              <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-amber-400 mx-auto" />
                <h4 className="text-base font-bold text-white">Request Sent to Finance Portal</h4>
                <p className="text-xs text-slate-400">
                  Your withdrawal request has been submitted for authorization. Once approved by the finance team, payment will be sent to your bank account.
                </p>
              </div>
            ) : (
              <form onSubmit={handleWithdrawRequestSubmit} className="space-y-4">
                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase text-amber-400 font-bold">
                      Pay to
                    </span>
                    <Building2 className="w-3.5 h-3.5 text-slate-500" />
                  </div>

                  {bankAccounts.length === 0 ? (
                    <p className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-amber-400 font-medium leading-relaxed">
                      No bank account linked yet. Add one in Account & Security Center → Settlement Accounts, then come back to request a payout.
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
                            onClick={() => {
                              setSelectedBankId(String(acc._id));
                              setErrorMsg('');
                            }}
                            className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                              selected
                                ? 'bg-amber-500/10 border-amber-500/40'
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
                              <p className="text-[10px] text-slate-400 truncate">
                                {acc.accountName}
                              </p>
                            </div>
                            <span
                              className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                                selected ? 'border-amber-400' : 'border-slate-600'
                              }`}
                            >
                              {selected && <span className="w-2 h-2 rounded-full bg-amber-400" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[10px] uppercase font-bold text-slate-400">
                      Withdrawal Amount (NGN)
                    </label>
                    <span className="text-[10px] text-amber-400">
                      Available: {metrics.availableForWithdrawal}
                    </span>
                  </div>
                  <input
                    type="number"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono focus:border-amber-500 focus:outline-none"
                    placeholder="Enter amount to withdraw"
                    required
                  />
                </div>

                <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowWithdrawModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={bankAccounts.length === 0 || availableBalanceRaw <= 0}
                    className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 shadow-md flex items-center gap-1.5"
                  >
                    <ArrowUpRight className="w-4 h-4" /> Continue
                  </button>
                </div>
              </form>
            )}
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

export default AsaMariaEscrowPayoutPage;
