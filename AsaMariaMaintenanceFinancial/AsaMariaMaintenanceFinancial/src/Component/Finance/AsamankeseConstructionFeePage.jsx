import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal'; // adjust path if needed
import {
  fetchConstructionFeeLedgerApi,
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
    actionText: 'Verify Milestone & Move to In Progress',
    nextStage: 'IN_PROGRESS',
    btnClass: 'bg-amber-700 hover:bg-amber-800 text-white',
  },
  IN_PROGRESS: {
    label: '2. In Progress',
    badge: 'bg-sky-100 text-sky-900 border-sky-300',
    dot: 'bg-sky-600',
    actionText: 'Confirm Contractor Payout (Paid)',
    nextStage: 'PAID',
    btnClass: 'bg-emerald-800 hover:bg-emerald-900 text-white',
  },
  PAID: {
    label: '3. Paid',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    dot: 'bg-emerald-600',
    actionText: 'Settled to Contractor',
    nextStage: null,
    btnClass: 'bg-stone-100 text-stone-400 cursor-not-allowed',
  },
};

export default function AsamankeseConstructionFeePage() {
  const navigate = useNavigate();

  const [constructionProfiles, setConstructionProfiles] = useState({});
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSimId, setSelectedSimId] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [pinAction, setPinAction] = useState(null);

  const [newForm, setNewForm] = useState({
    constructionSimId: '',
    feeType: 'Structural Phase Milestone',
    propertyRef: '',
    requestedAmount: '',
    notes: '',
  });

  const loadConstructionLedger = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchConstructionFeeLedgerApi();
      const profiles = res.constructionProfiles || {};
      setConstructionProfiles(profiles);
      setRequests(res.requests || []);
      const firstId = Object.keys(profiles)[0] || '';
      setSelectedSimId((prev) => (prev && profiles[prev] ? prev : firstId));
      setNewForm((prev) => ({
        ...prev,
        constructionSimId:
          prev.constructionSimId && profiles[prev.constructionSimId]
            ? prev.constructionSimId
            : firstId,
      }));
    } catch (err) {
      console.error('Error loading construction ledger:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConstructionLedger();
  }, [loadConstructionLedger]);

  const handleAdvanceStage = (req, nextStage) => {
    if (!nextStage) return;
    const contractor = constructionProfiles[req.constructionSimId];
    setPinAction({
      title: nextStage === 'PAID' ? 'Authorize Contractor Payout' : 'Move to In Progress',
      confirmLabel: nextStage === 'PAID' ? 'Mark Paid' : 'Confirm',
      details: [
        { label: 'Request ID', value: req.id },
        { label: 'Construction Firm', value: contractor?.firmName || 'Contractor' },
        { label: 'Amount', value: NGN(req.payableAmount || req.requestedAmount) },
      ],
      run: async (pin) => {
        await updateFinancePayoutStageApi(req.id, nextStage, pin);
        await loadConstructionLedger();
      },
    });
  };

  const handleCreateRequest = (e) => {
    e.preventDefault();
    const amount = Number(newForm.requestedAmount);
    const contractor = constructionProfiles[newForm.constructionSimId];
    if (!contractor || !amount || !newForm.propertyRef) return;

    if (amount > contractor.totalAvailableBalance) {
      alert(
        `Requested amount exceeds ${contractor.firmName}'s available wallet balance (${NGN(
          contractor.totalAvailableBalance
        )}).`
      );
      return;
    }

    setPinAction({
      title: 'Log Construction Payout',
      confirmLabel: 'Create Request',
      details: [
        { label: 'Construction Firm', value: contractor.firmName },
        { label: 'Milestone', value: newForm.feeType },
        { label: 'Amount', value: NGN(amount) },
      ],
      run: async (pin) => {
        await createFinancePayoutApi(
          {
            streamId: 'construction-fee',
            beneficiaryId: newForm.constructionSimId,
            feeType: newForm.feeType,
            propertyRef: newForm.propertyRef,
            requestedAmount: amount,
            notes: newForm.notes || 'Construction milestone fee payout initiated',
          },
          pin
        );
        setSelectedSimId(newForm.constructionSimId);
        setNewForm((prev) => ({ ...prev, propertyRef: '', requestedAmount: '', notes: '' }));
        setIsNewModalOpen(false);
        await loadConstructionLedger();
      },
    });
  };

  const contractorList = Object.values(constructionProfiles);
  const activeContractor = constructionProfiles[selectedSimId] || contractorList[0] || null;

  const totalAllAvailable = contractorList.reduce((sum, c) => sum + c.totalAvailableBalance, 0);
  const totalAllPaid = contractorList.reduce((sum, c) => sum + c.totalPaidToContractor, 0);

  const filteredRequests = requests.filter((r) => {
    const matchesStage = stageFilter === 'ALL' || r.stage === stageFilter;
    const contractor = constructionProfiles[r.constructionSimId];
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      r.id.toLowerCase().includes(q) ||
      r.propertyRef.toLowerCase().includes(q) ||
      r.feeType.toLowerCase().includes(q) ||
      (contractor && contractor.firmName.toLowerCase().includes(q));
    return matchesStage && matchesSearch;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <p className="text-stone-600 font-bold animate-pulse">
          Loading Construction Contractor Ledger...
        </p>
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
              Construction Contractor Wallet & Milestone Ledger
            </h1>
            <p className="text-stone-400 text-sm mt-1">
              SIM-verified construction firms, milestone escrow reserves, and 3-stage disbursements
            </p>
          </div>

          <button
            onClick={() => setIsNewModalOpen(true)}
            className="self-start md:self-auto bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm px-5 py-3 rounded-lg transition cursor-pointer"
          >
            + Log Construction Payout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-8">
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-stone-500 font-semibold">
              Total Available To Initiate
            </p>
            <p className="text-2xl font-extrabold text-stone-900 mt-2">{NGN(totalAllAvailable)}</p>
            <p className="text-xs text-stone-500 mt-1">Funded partner fees not yet requested</p>
          </div>

          <div className="bg-white border border-emerald-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-emerald-800 font-semibold">
              Cumulative Paid to Contractors
            </p>
            <p className="text-2xl font-extrabold text-emerald-900 mt-2">{NGN(totalAllPaid)}</p>
            <p className="text-xs text-stone-500 mt-1">Lifetime settled construction tranches</p>
          </div>

          <div className="bg-white border border-amber-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-amber-800 font-semibold">
              Active Construction Payouts
            </p>
            <p className="text-2xl font-extrabold text-amber-900 mt-2">
              {requests.filter((r) => r.stage !== 'PAID' && r.stage !== 'REJECTED').length} Pending
            </p>
            <p className="text-xs text-stone-500 mt-1">Initiated & In Progress stages</p>
          </div>
        </section>

        {activeContractor && (
          <section className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-stone-200">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-700">
                  Construction Firm SIM & Wallet Inspector
                </span>
                <h2 className="text-lg font-bold text-stone-900 mt-0.5">
                  Contractor SIM Credentials & Escrow Balances
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Select Firm:
                </label>
                <select
                  value={selectedSimId}
                  onChange={(e) => setSelectedSimId(e.target.value)}
                  className="text-sm font-semibold border border-stone-300 rounded-lg px-4 py-2.5 bg-[#FAF8F5] focus:outline-none focus:border-stone-900"
                >
                  {contractorList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firmName} ({c.contractorCode})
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
                      {activeContractor.firmName}
                    </h3>
                    <p className="text-xs text-stone-600 font-semibold mt-0.5">
                      Lead Contact: {activeContractor.tradeSpecialty}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono bg-stone-900 text-amber-300 px-2.5 py-1 rounded shrink-0">
                    {activeContractor.contractorCode}
                  </span>
                </div>

                <div className="bg-stone-900 text-stone-200 rounded-lg p-3 text-xs font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-stone-400">PARTNER SIM ID:</span>
                    <span className="text-amber-400 font-bold">
                      {activeContractor.id.slice(-8).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">SIM ICCID:</span>
                    <span>{activeContractor.iccid}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">SIM MSISDN:</span>
                    <span>{activeContractor.msisdn}</span>
                  </div>
                </div>

                <div className="pt-1 text-xs space-y-1 text-stone-700">
                  <p>
                    <span className="font-bold text-stone-900">Email:</span> {activeContractor.email}
                  </p>
                  <p>
                    <span className="font-bold text-stone-900">Settlement Bank:</span>{' '}
                    {activeContractor.bankName} —{' '}
                    <span className="font-mono">{activeContractor.accountNumber}</span>
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                      Total Paid to Contractor (Settled)
                    </span>
                    <p className="text-3xl font-extrabold text-emerald-950 mt-3">
                      {NGN(activeContractor.totalPaidToContractor)}
                    </p>
                  </div>
                  <p className="text-xs text-emerald-800 mt-4">
                    Completed transfers settled to {activeContractor.bankName}
                  </p>
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                      Available To Initiate
                    </span>
                    <p className="text-3xl font-extrabold text-amber-950 mt-3">
                      {NGN(activeContractor.totalAvailableBalance)}
                    </p>
                  </div>
                  <p className="text-xs text-amber-800 mt-4">
                    Awaiting approval: {NGN(activeContractor.totalAwaitingApproval)} · Unpaid balance:{' '}
                    {NGN(activeContractor.totalUnpaidBalance)}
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
                Construction Contractor Withdrawal Ledger
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Click any row to inspect the construction firm&apos;s SIM credentials and balances
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                placeholder="Search firm, project, ref..."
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
                  <th className="py-3.5 px-5">Construction Firm</th>
                  <th className="py-3.5 px-5">Milestone & Project</th>
                  <th className="py-3.5 px-5">Firm Balances</th>
                  <th className="py-3.5 px-5">Payable Amount</th>
                  <th className="py-3.5 px-5">Stage</th>
                  <th className="py-3.5 px-5 text-right">Workflow Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-sm">
                {filteredRequests.map((req) => {
                  const contractor = constructionProfiles[req.constructionSimId];
                  const st = STAGE_CONFIG[req.stage] || STAGE_CONFIG.INITIATED;
                  const isSelected = req.constructionSimId === selectedSimId;

                  return (
                    <tr
                      key={req.id}
                      onClick={() => setSelectedSimId(req.constructionSimId)}
                      className={`transition cursor-pointer ${
                        isSelected ? 'bg-amber-50/50' : 'hover:bg-[#FAF8F5]'
                      }`}
                    >
                      <td className="py-4 px-5">
                        <span className="font-mono font-bold text-stone-900">{req.id}</span>
                        <p className="text-xs text-stone-500 mt-0.5">{req.date}</p>
                      </td>

                      <td className="py-4 px-5">
                        <p className="font-bold text-stone-900">{contractor?.firmName}</p>
                        <p className="text-xs font-mono text-stone-500 mt-0.5">
                          {contractor?.contractorCode} • {contractor?.bankName}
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
                          Paid: {NGN(contractor?.totalPaidToContractor || 0)}
                        </p>
                        <p className="text-amber-900 font-bold mt-0.5">
                          Avail: {NGN(contractor?.totalAvailableBalance || 0)}
                        </p>
                        <p className="text-sky-800 mt-0.5">
                          Awaiting: {NGN(contractor?.totalAwaitingApproval || 0)}
                        </p>
                      </td>

                      <td className="py-4 px-5 font-extrabold text-stone-900">
                        {NGN(req.payableAmount || req.requestedAmount)}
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
              <h3 className="text-lg font-bold text-stone-900">Log Construction Payout</h3>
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
                  Select Construction Firm
                </label>
                <select
                  value={newForm.constructionSimId}
                  onChange={(e) => setNewForm({ ...newForm, constructionSimId: e.target.value })}
                  className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
                >
                  {contractorList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firmName} — Avail: {NGN(c.totalAvailableBalance)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Milestone Category
                  </label>
                  <select
                    value={newForm.feeType}
                    onChange={(e) => setNewForm({ ...newForm, feeType: e.target.value })}
                    className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
                  >
                    <option value="Substructure & Foundation">Substructure & Foundation</option>
                    <option value="Structural Phase Milestone">Structural Phase Milestone</option>
                    <option value="Roofing & MEP Installation">Roofing & MEP Installation</option>
                    <option value="Finishing & Handover">Finishing & Handover</option>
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
                    placeholder="2500000"
                    value={newForm.requestedAmount}
                    onChange={(e) => setNewForm({ ...newForm, requestedAmount: e.target.value })}
                    className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                  Project Reference
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., BLD-9482 — 4-Bed Contemporary Duplex"
                  value={newForm.propertyRef}
                  onChange={(e) => setNewForm({ ...newForm, propertyRef: e.target.value })}
                  className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                  Treasury Notes
                </label>
                <input
                  type="text"
                  placeholder="Optional inspection notes"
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
