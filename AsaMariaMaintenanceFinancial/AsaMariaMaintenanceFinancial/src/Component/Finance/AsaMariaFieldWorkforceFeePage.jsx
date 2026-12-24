import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';
import {
  fetchFieldWorkforceLedgerApi,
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
    actionText: 'Verify Work Order & Move to In Progress',
    nextStage: 'IN_PROGRESS',
    btnClass: 'bg-amber-700 hover:bg-amber-800 text-white',
  },
  IN_PROGRESS: {
    label: '2. In Progress',
    badge: 'bg-sky-100 text-sky-900 border-sky-300',
    dot: 'bg-sky-600',
    actionText: 'Confirm Artisan Payout (Paid)',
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

export default function AsaMariaFieldWorkforceFeePage() {
  const navigate = useNavigate();

  const [workforceProfiles, setWorkforceProfiles] = useState({});
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSimId, setSelectedSimId] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [pinAction, setPinAction] = useState(null);

  const [newForm, setNewForm] = useState({
    workforceSimId: '',
    feeType: 'Plumbing & Piping',
    propertyRef: '',
    requestedAmount: '',
    notes: '',
  });

  const loadWorkforceLedger = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchFieldWorkforceLedgerApi();
      const profiles = res.workforceProfiles || {};
      setWorkforceProfiles(profiles);
      setRequests(res.requests || []);
      const firstId = Object.keys(profiles)[0] || '';
      setSelectedSimId((prev) => (prev && profiles[prev] ? prev : firstId));
      setNewForm((prev) => ({
        ...prev,
        workforceSimId:
          prev.workforceSimId && profiles[prev.workforceSimId] ? prev.workforceSimId : firstId,
      }));
    } catch (err) {
      console.error('Error loading workforce ledger:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkforceLedger();
  }, [loadWorkforceLedger]);

  const handleAdvanceStage = (req, nextStage) => {
    if (!nextStage) return;
    const worker = workforceProfiles[req.workforceSimId];
    setPinAction({
      title: nextStage === 'PAID' ? 'Authorize Artisan Payout' : 'Move to In Progress',
      confirmLabel: nextStage === 'PAID' ? 'Mark Paid' : 'Confirm',
      details: [
        { label: 'Request ID', value: req.id },
        { label: 'Contractor', value: worker?.contractorName || 'Contractor' },
        { label: 'Amount', value: NGN(req.requestedAmount) },
      ],
      run: async (pin) => {
        await updateFinancePayoutStageApi(req.id, nextStage, pin);
        await loadWorkforceLedger();
      },
    });
  };

  const handleCreateRequest = (e) => {
    e.preventDefault();
    const amount = Number(newForm.requestedAmount);
    const worker = workforceProfiles[newForm.workforceSimId];
    if (!worker || !amount || !newForm.propertyRef) return;

    if (amount > worker.totalAvailableBalance) {
      alert(
        `Requested amount exceeds ${worker.contractorName}'s available balance (${NGN(
          worker.totalAvailableBalance
        )}).`
      );
      return;
    }

    setPinAction({
      title: 'Log Fieldwork Force Payout',
      confirmLabel: 'Create Request',
      details: [
        { label: 'Contractor', value: worker.contractorName },
        { label: 'Trade', value: newForm.feeType },
        { label: 'Amount', value: NGN(amount) },
      ],
      run: async (pin) => {
        await createFinancePayoutApi(
          {
            streamId: 'fieldwork-force',
            beneficiaryId: newForm.workforceSimId,
            feeType: newForm.feeType,
            propertyRef: newForm.propertyRef,
            requestedAmount: amount,
            notes: newForm.notes || 'Fieldwork artisan service payout initiated',
          },
          pin
        );
        setSelectedSimId(newForm.workforceSimId);
        setNewForm((prev) => ({ ...prev, propertyRef: '', requestedAmount: '', notes: '' }));
        setIsNewModalOpen(false);
        await loadWorkforceLedger();
      },
    });
  };

  const workerList = Object.values(workforceProfiles);
  const activeWorker = workforceProfiles[selectedSimId] || workerList[0] || null;

  const totalAllWorkersAvailable = workerList.reduce((sum, w) => sum + w.totalAvailableBalance, 0);
  const totalAllWorkersPaid = workerList.reduce((sum, w) => sum + w.totalPaidToContractor, 0);

  const filteredRequests = requests.filter((r) => {
    const matchesStage = stageFilter === 'ALL' || r.stage === stageFilter;
    const worker = workforceProfiles[r.workforceSimId];
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      r.id.toLowerCase().includes(q) ||
      r.propertyRef.toLowerCase().includes(q) ||
      r.feeType.toLowerCase().includes(q) ||
      (worker && worker.contractorName.toLowerCase().includes(q));
    return matchesStage && matchesSearch;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <p className="text-stone-600 font-bold animate-pulse">Loading Fieldwork Force Ledger...</p>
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
              Fieldwork Force & Artisan Fee Ledger
            </h1>
            <p className="text-stone-400 text-sm mt-1">
              SIM-verified facility maintenance artisans, survey crews, and 3-stage service payouts
            </p>
          </div>

          <button
            onClick={() => setIsNewModalOpen(true)}
            className="self-start md:self-auto bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm px-5 py-3 rounded-lg transition cursor-pointer"
          >
            + Log Fieldwork Payout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-8">
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-stone-500 font-semibold">
              Total Fieldwork Escrow Available
            </p>
            <p className="text-2xl font-extrabold text-stone-900 mt-2">
              {NGN(totalAllWorkersAvailable)}
            </p>
            <p className="text-xs text-stone-500 mt-1">Cleared maintenance & artisan reserves</p>
          </div>

          <div className="bg-white border border-emerald-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-emerald-800 font-semibold">
              Cumulative Paid to Field Contractors
            </p>
            <p className="text-2xl font-extrabold text-emerald-900 mt-2">
              {NGN(totalAllWorkersPaid)}
            </p>
            <p className="text-xs text-stone-500 mt-1">Lifetime settled service work orders</p>
          </div>

          <div className="bg-white border border-amber-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-amber-800 font-semibold">
              Active Fieldwork Payouts
            </p>
            <p className="text-2xl font-extrabold text-amber-900 mt-2">
              {requests.filter((r) => r.stage !== 'PAID').length} Pending
            </p>
            <p className="text-xs text-stone-500 mt-1">Initiated & In Progress stages</p>
          </div>
        </section>

        {activeWorker && (
          <section className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-stone-200">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-700">
                  Fieldwork SIM & Artisan Ledger Inspector
                </span>
                <h2 className="text-lg font-bold text-stone-900 mt-0.5">
                  Contractor SIM Profile & Service Balances
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Select Contractor:
                </label>
                <select
                  value={selectedSimId}
                  onChange={(e) => setSelectedSimId(e.target.value)}
                  className="text-sm font-semibold border border-stone-300 rounded-lg px-4 py-2.5 bg-[#FAF8F5] focus:outline-none focus:border-stone-900"
                >
                  {workerList.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.contractorName} — {w.tradeSpecialty}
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
                      {activeWorker.contractorName}
                    </h3>
                    <p className="text-xs text-stone-600 font-semibold mt-0.5">
                      Specialty: {activeWorker.tradeSpecialty}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono bg-stone-900 text-amber-300 px-2.5 py-1 rounded shrink-0">
                    {activeWorker.contractorCode}
                  </span>
                </div>

                <div className="bg-stone-900 text-stone-200 rounded-lg p-3 text-xs font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-stone-400">WORKFORCE SIM ID:</span>
                    <span className="text-amber-400 font-bold">{activeWorker.id.slice(-8).toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">SIM ICCID:</span>
                    <span>{activeWorker.iccid}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">SIM MSISDN:</span>
                    <span>{activeWorker.msisdn}</span>
                  </div>
                </div>

                <div className="pt-1 text-xs space-y-1 text-stone-700">
                  <p>
                    <span className="font-bold text-stone-900">Email:</span> {activeWorker.email}
                  </p>
                  <p>
                    <span className="font-bold text-stone-900">Settlement Bank:</span>{' '}
                    {activeWorker.bankName} — <span className="font-mono">{activeWorker.accountNumber}</span>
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
                      {NGN(activeWorker.totalPaidToContractor)}
                    </p>
                  </div>
                  <p className="text-xs text-emerald-800 mt-4">
                    Completed transfers settled to {activeWorker.bankName}
                  </p>
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                      Total Available Balance
                    </span>
                    <p className="text-3xl font-extrabold text-amber-950 mt-3">
                      {NGN(activeWorker.totalAvailableBalance)}
                    </p>
                  </div>
                  <p className="text-xs text-amber-800 mt-4">
                    Verified site work order funds ready for contractor payout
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
                Fieldwork Force Withdrawal & Disbursement Ledger
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Click any row to inspect the contractor&apos;s SIM credentials and escrow balances above
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                placeholder="Search contractor, site, trade..."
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
                  <th className="py-3.5 px-5">Contractor & SIM</th>
                  <th className="py-3.5 px-5">Service & Property Site</th>
                  <th className="py-3.5 px-5">Contractor Balances</th>
                  <th className="py-3.5 px-5">Requested Payout</th>
                  <th className="py-3.5 px-5">Stage</th>
                  <th className="py-3.5 px-5 text-right">Workflow Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-sm">
                {filteredRequests.map((req) => {
                  const worker = workforceProfiles[req.workforceSimId];
                  const st = STAGE_CONFIG[req.stage] || STAGE_CONFIG.INITIATED;
                  const isSelected = req.workforceSimId === selectedSimId;

                  return (
                    <tr
                      key={req.id}
                      onClick={() => setSelectedSimId(req.workforceSimId)}
                      className={`transition cursor-pointer ${
                        isSelected ? 'bg-amber-50/50' : 'hover:bg-[#FAF8F5]'
                      }`}
                    >
                      <td className="py-4 px-5">
                        <span className="font-mono font-bold text-stone-900">{req.id}</span>
                        <p className="text-xs text-stone-500 mt-0.5">{req.date}</p>
                      </td>

                      <td className="py-4 px-5">
                        <p className="font-bold text-stone-900">{worker?.contractorName}</p>
                        <p className="text-xs font-mono text-stone-500 mt-0.5">
                          {worker?.contractorCode} • {worker?.bankName}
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
                          Paid: {NGN(worker?.totalPaidToContractor || 0)}
                        </p>
                        <p className="text-amber-900 font-bold mt-0.5">
                          Avail: {NGN(worker?.totalAvailableBalance || 0)}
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
              <h3 className="text-lg font-bold text-stone-900">Log Fieldwork Force Payout</h3>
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
                  Select Contractor (SIM Account)
                </label>
                <select
                  value={newForm.workforceSimId}
                  onChange={(e) => setNewForm({ ...newForm, workforceSimId: e.target.value })}
                  className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
                >
                  {workerList.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.contractorName} — Avail: {NGN(w.totalAvailableBalance)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Fieldwork Trade Category
                  </label>
                  <select
                    value={newForm.feeType}
                    onChange={(e) => setNewForm({ ...newForm, feeType: e.target.value })}
                    className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
                  >
                    <option value="Plumbing & Piping">Plumbing & Piping</option>
                    <option value="Electrical & Solar Installation">Electrical & Solar</option>
                    <option value="HVAC & Air Conditioning">HVAC & Air Conditioning</option>
                    <option value="Carpentry & Interior Fitout">Carpentry & Fitout</option>
                    <option value="Facility Structural Inspection">Structural Inspection</option>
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
                    placeholder="250000"
                    value={newForm.requestedAmount}
                    onChange={(e) => setNewForm({ ...newForm, requestedAmount: e.target.value })}
                    className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                  Property / Site Reference
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Block C, Lekki Palm Estate"
                  value={newForm.propertyRef}
                  onChange={(e) => setNewForm({ ...newForm, propertyRef: e.target.value })}
                  className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                  Work Order Notes
                </label>
                <input
                  type="text"
                  placeholder="Optional inspection or work order notes"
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