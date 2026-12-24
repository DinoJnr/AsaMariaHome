import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';
import {
  fetchLegalFeeLedgerApi,
  createFinancePayoutApi,
  updateFinancePayoutStageApi,
} from '../../api/financeApi/finance.api';

const NGN = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(amount || 0);

const STAGE_CONFIG = {
  INITIATED: {
    label: '1. Initiated',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    dot: 'bg-amber-600',
    actionText: 'Verify Brief & Move to In Progress',
    nextStage: 'IN_PROGRESS',
    btnClass: 'bg-amber-700 hover:bg-amber-800 text-white',
  },
  IN_PROGRESS: {
    label: '2. In Progress',
    badge: 'bg-sky-100 text-sky-900 border-sky-300',
    dot: 'bg-sky-600',
    actionText: 'Confirm Legal Settlement (Paid)',
    nextStage: 'PAID',
    btnClass: 'bg-emerald-800 hover:bg-emerald-900 text-white',
  },
  PAID: {
    label: '3. Paid',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    dot: 'bg-emerald-600',
    actionText: 'Settled to Law Firm',
    nextStage: null,
    btnClass: 'bg-stone-100 text-stone-400 cursor-not-allowed',
  },
};

export default function AsaMariaLegalFeePage() {
  const navigate = useNavigate();

  const [legalSimProfiles, setLegalSimProfiles] = useState({});
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSimId, setSelectedSimId] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [pinAction, setPinAction] = useState(null);

  const [newForm, setNewForm] = useState({
    legalSimId: '',
    feeType: 'Deed of Assignment & Perfection',
    propertyRef: '',
    requestedAmount: '',
    notes: '',
  });

  const loadLegalLedger = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchLegalFeeLedgerApi();
      const profiles = res.legalSimProfiles || {};
      setLegalSimProfiles(profiles);
      setRequests(res.requests || []);
      const firstId = Object.keys(profiles)[0] || '';
      setSelectedSimId((prev) => (prev && profiles[prev] ? prev : firstId));
      setNewForm((prev) => ({
        ...prev,
        legalSimId: prev.legalSimId && profiles[prev.legalSimId] ? prev.legalSimId : firstId,
      }));
    } catch (err) {
      console.error('Error loading legal ledger:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLegalLedger();
  }, [loadLegalLedger]);

  const handleAdvanceStage = (req, nextStage) => {
    if (!nextStage) return;
    const firm = legalSimProfiles[req.legalSimId];
    setPinAction({
      title: nextStage === 'PAID' ? 'Authorize Legal Settlement' : 'Move to In Progress',
      confirmLabel: nextStage === 'PAID' ? 'Mark Paid' : 'Confirm',
      details: [
        { label: 'Request ID', value: req.id },
        { label: 'Law Firm', value: firm?.lawFirmName || 'Law Firm' },
        { label: 'Amount', value: NGN(req.requestedAmount) },
      ],
      run: async (pin) => {
        await updateFinancePayoutStageApi(req.id, nextStage, pin);
        await loadLegalLedger();
      },
    });
  };

  const handleCreateRequest = (e) => {
    e.preventDefault();
    const amount = Number(newForm.requestedAmount);
    const firm = legalSimProfiles[newForm.legalSimId];
    if (!firm || !amount || !newForm.propertyRef) return;

    if (amount > firm.totalAvailableBalance) {
      alert(
        `Requested amount exceeds ${firm.lawFirmName}'s available escrow balance (${NGN(
          firm.totalAvailableBalance
        )}).`
      );
      return;
    }

    setPinAction({
      title: 'Log Legal Fee Withdrawal',
      confirmLabel: 'Create Request',
      details: [
        { label: 'Law Firm', value: firm.lawFirmName },
        { label: 'Category', value: newForm.feeType },
        { label: 'Amount', value: NGN(amount) },
      ],
      run: async (pin) => {
        await createFinancePayoutApi(
          {
            streamId: 'legal-fee',
            beneficiaryId: newForm.legalSimId,
            feeType: newForm.feeType,
            propertyRef: newForm.propertyRef,
            requestedAmount: amount,
            notes: newForm.notes || 'Legal fee payout request initiated',
          },
          pin
        );
        setSelectedSimId(newForm.legalSimId);
        setNewForm((prev) => ({ ...prev, propertyRef: '', requestedAmount: '', notes: '' }));
        setIsNewModalOpen(false);
        await loadLegalLedger();
      },
    });
  };

  const firmList = Object.values(legalSimProfiles);
  const activeFirm = legalSimProfiles[selectedSimId] || firmList[0] || null;

  const totalAllFirmsAvailable = firmList.reduce((sum, f) => sum + f.totalAvailableBalance, 0);
  const totalAllFirmsPaid = firmList.reduce((sum, f) => sum + f.totalPaidToFirm, 0);

  const filteredRequests = requests.filter((r) => {
    const matchesStage = stageFilter === 'ALL' || r.stage === stageFilter;
    const firm = legalSimProfiles[r.legalSimId];
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      r.id.toLowerCase().includes(q) ||
      r.propertyRef.toLowerCase().includes(q) ||
      r.feeType.toLowerCase().includes(q) ||
      (firm && firm.lawFirmName.toLowerCase().includes(q));
    return matchesStage && matchesSearch;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <p className="text-stone-600 font-bold animate-pulse">Loading Legal Escrow Ledger...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 font-sans">
      <header className="bg-stone-950 text-[#FAF8F5] border-b border-stone-800 px-6 lg:px-10 py-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <button
              onClick={() => navigate('/finance/dashboard')}
              className="text-xs font-bold uppercase tracking-widest text-amber-400 hover:text-amber-300 flex items-center gap-1.5 mb-2 cursor-pointer"
            >
              ← Back to Financial Dashboard
            </button>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              Legal Fee & Solicitor Escrow Ledger
            </h1>
            <p className="text-stone-400 text-sm mt-1">
              SIM-verified solicitor escrow accounts, documentation fee balances, and 3-stage disbursements
            </p>
          </div>

          <button
            onClick={() => setIsNewModalOpen(true)}
            className="self-start md:self-auto bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm px-5 py-3 rounded-lg transition cursor-pointer"
          >
            + Log Legal Fee Withdrawal
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-8">
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-stone-500 font-semibold">
              Total Legal Escrow Available (All Firms)
            </p>
            <p className="text-2xl font-extrabold text-stone-900 mt-2">
              {NGN(totalAllFirmsAvailable)}
            </p>
            <p className="text-xs text-stone-500 mt-1">Held in escrow for active legal briefs</p>
          </div>

          <div className="bg-white border border-emerald-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-emerald-800 font-semibold">
              Cumulative Paid to Law Firms
            </p>
            <p className="text-2xl font-extrabold text-emerald-900 mt-2">
              {NGN(totalAllFirmsPaid)}
            </p>
            <p className="text-xs text-stone-500 mt-1">Lifetime settled solicitor & perfection fees</p>
          </div>

          <div className="bg-white border border-amber-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-amber-800 font-semibold">
              Active Legal Disbursements
            </p>
            <p className="text-2xl font-extrabold text-amber-900 mt-2">
              {requests.filter((r) => r.stage !== 'PAID').length} Pending
            </p>
            <p className="text-xs text-stone-500 mt-1">Initiated & In Progress stages</p>
          </div>
        </section>

        {activeFirm && (
          <section className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-stone-200">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-700">
                  Legal SIM & Solicitor Ledger Inspector
                </span>
                <h2 className="text-lg font-bold text-stone-900 mt-0.5">
                  Law Firm SIM Identity & Escrow Balances
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Select Law Firm:
                </label>
                <select
                  value={selectedSimId}
                  onChange={(e) => setSelectedSimId(e.target.value)}
                  className="text-sm font-semibold border border-stone-300 rounded-lg px-4 py-2.5 bg-[#FAF8F5] focus:outline-none focus:border-stone-900"
                >
                  {firmList.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.lawFirmName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
              <div className="lg:col-span-5 bg-[#FAF8F5] border border-stone-200 rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-stone-900">
                      {activeFirm.lawFirmName}
                    </h3>
                    <p className="text-xs text-stone-600 font-semibold mt-0.5">
                      Principal: {activeFirm.principalSolicitor}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono bg-stone-900 text-amber-300 px-2.5 py-1 rounded shrink-0">
                    {activeFirm.barCallNumber}
                  </span>
                </div>

                <div className="bg-stone-900 text-stone-200 rounded-lg p-3 text-xs font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-stone-400">LEGAL SIM ID:</span>
                    <span className="text-amber-400 font-bold">{activeFirm.id.slice(-8).toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">SIM ICCID:</span>
                    <span>{activeFirm.iccid}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">SIM MSISDN:</span>
                    <span>{activeFirm.msisdn}</span>
                  </div>
                </div>

                <div className="pt-1 text-xs space-y-1 text-stone-700">
                  <p>
                    <span className="font-bold text-stone-900">Roll No:</span> {activeFirm.firmCacReg}
                  </p>
                  <p>
                    <span className="font-bold text-stone-900">Settlement Bank:</span>{' '}
                    {activeFirm.bankName} — <span className="font-mono">{activeFirm.accountNumber}</span>
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                      Total Paid to Law Firm (Settled)
                    </span>
                    <p className="text-3xl font-extrabold text-emerald-950 mt-3">
                      {NGN(activeFirm.totalPaidToFirm)}
                    </p>
                  </div>
                  <p className="text-xs text-emerald-800 mt-4">
                    Completed transfers settled to {activeFirm.bankName}
                  </p>
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                      Total Available Balance
                    </span>
                    <p className="text-3xl font-extrabold text-amber-950 mt-3">
                      {NGN(activeFirm.totalAvailableBalance)}
                    </p>
                  </div>
                  <p className="text-xs text-amber-800 mt-4">
                    Cleared legal fees in escrow ready for solicitor withdrawal
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="bg-white border border-stone-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-6 border-b border-stone-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Legal Fee Withdrawal & Disbursement Ledger
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Click any row to inspect the law firm&apos;s SIM credentials and escrow balances above
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                placeholder="Search firm, property, brief..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="text-sm border border-stone-300 rounded-lg px-3.5 py-2 bg-[#FAF8F5] focus:outline-none focus:border-stone-900"
              />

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
                  <th className="py-3.5 px-5">Request ID</th>
                  <th className="py-3.5 px-5">Law Firm & SIM</th>
                  <th className="py-3.5 px-5">Legal Service & Property</th>
                  <th className="py-3.5 px-5">Firm Balances</th>
                  <th className="py-3.5 px-5">Requested Payout</th>
                  <th className="py-3.5 px-5">Stage</th>
                  <th className="py-3.5 px-5 text-right">Workflow Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-sm">
                {filteredRequests.map((req) => {
                  const firm = legalSimProfiles[req.legalSimId];
                  const st = STAGE_CONFIG[req.stage] || STAGE_CONFIG.INITIATED;
                  const isSelected = req.legalSimId === selectedSimId;

                  return (
                    <tr
                      key={req.id}
                      onClick={() => setSelectedSimId(req.legalSimId)}
                      className={`transition cursor-pointer ${
                        isSelected ? 'bg-amber-50/50' : 'hover:bg-[#FAF8F5]'
                      }`}
                    >
                      <td className="py-4 px-5">
                        <span className="font-mono font-bold text-stone-900">{req.id}</span>
                        <p className="text-xs text-stone-500 mt-0.5">{req.date}</p>
                      </td>

                      <td className="py-4 px-5">
                        <p className="font-bold text-stone-900">{firm?.lawFirmName}</p>
                        <p className="text-xs font-mono text-stone-500 mt-0.5">
                          {firm?.barCallNumber} • {firm?.bankName}
                        </p>
                      </td>

                      <td className="py-4 px-5">
                        <span className="text-xs font-bold text-stone-700 bg-stone-100 px-2 py-0.5 rounded">
                          {req.feeType}
                        </span>
                        <p className="text-xs text-stone-600 mt-1 font-medium">{req.propertyRef}</p>
                      </td>

                      <td className="py-4 px-5 text-xs">
                        <p className="text-emerald-800 font-semibold">
                          Paid: {NGN(firm?.totalPaidToFirm || 0)}
                        </p>
                        <p className="text-amber-900 font-bold mt-0.5">
                          Avail: {NGN(firm?.totalAvailableBalance || 0)}
                        </p>
                      </td>

                      <td className="py-4 px-5 font-extrabold text-stone-900">
                        {NGN(req.requestedAmount)}
                      </td>

                      <td className="py-4 px-5">
                        <span
                          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border ${st.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`}></span>
                          {st.label}
                        </span>
                      </td>

                      <td
                        className="py-4 px-5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          disabled={!st.nextStage}
                          onClick={() => handleAdvanceStage(req, st.nextStage)}
                          className={`text-xs font-bold px-3.5 py-2 rounded-lg transition ${st.btnClass} ${
                            st.nextStage ? 'cursor-pointer' : ''
                          }`}
                        >
                          {st.actionText}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-stone-200">
              <h3 className="text-lg font-bold text-stone-900">Log Legal Fee Withdrawal</h3>
              <button
                onClick={() => setIsNewModalOpen(false)}
                className="text-stone-400 hover:text-stone-900 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                  Select Law Firm (SIM Account)
                </label>
                <select
                  value={newForm.legalSimId}
                  onChange={(e) => setNewForm({ ...newForm, legalSimId: e.target.value })}
                  className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
                >
                  {firmList.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.lawFirmName} — Avail: {NGN(f.totalAvailableBalance)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Legal Fee Category
                  </label>
                  <select
                    value={newForm.feeType}
                    onChange={(e) => setNewForm({ ...newForm, feeType: e.target.value })}
                    className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
                  >
                    <option value="Deed of Assignment & Perfection">Deed of Assignment</option>
                    <option value="Title Search & C of O Verification">Title & C of O Search</option>
                    <option value="Tenancy Agreement Drafting">Tenancy Agreement</option>
                    <option value="Power of Attorney & Consent">Governor&apos;s Consent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Withdrawal Amount (NGN)
                  </label>
                  <input
                    type="number"
                    min="100"
                    required
                    placeholder="750000"
                    value={newForm.requestedAmount}
                    onChange={(e) => setNewForm({ ...newForm, requestedAmount: e.target.value })}
                    className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                  Property / Brief Reference
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Plot 18, Osborne Foreshore Ikoyi"
                  value={newForm.propertyRef}
                  onChange={(e) => setNewForm({ ...newForm, propertyRef: e.target.value })}
                  className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                  Brief / Treasury Notes
                </label>
                <input
                  type="text"
                  placeholder="Optional verification notes"
                  value={newForm.notes}
                  onChange={(e) => setNewForm({ ...newForm, notes: e.target.value })}
                  className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="px-4 py-2.5 text-sm font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-bold bg-stone-950 hover:bg-stone-800 text-white rounded-lg cursor-pointer"
                >
                  Create as Initiated
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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