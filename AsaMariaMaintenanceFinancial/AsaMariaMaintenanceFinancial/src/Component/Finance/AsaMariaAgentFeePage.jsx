import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';
import {
  fetchAgentFeeLedgerApi,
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
    actionText: 'Verify & Move to In Progress',
    nextStage: 'IN_PROGRESS',
    btnClass: 'bg-amber-700 hover:bg-amber-800 text-white',
  },
  IN_PROGRESS: {
    label: '2. In Progress',
    badge: 'bg-sky-100 text-sky-900 border-sky-300',
    dot: 'bg-sky-600',
    actionText: 'Confirm Bank Transfer (Paid)',
    nextStage: 'PAID',
    btnClass: 'bg-emerald-800 hover:bg-emerald-900 text-white',
  },
  PAID: {
    label: '3. Paid',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    dot: 'bg-emerald-600',
    actionText: 'Settled to Agent Account',
    nextStage: null,
    btnClass: 'bg-stone-100 text-stone-400 cursor-not-allowed',
  },
  REJECTED: {
    label: 'Declined',
    badge: 'bg-rose-100 text-rose-900 border-rose-300',
    dot: 'bg-rose-600',
    actionText: 'Declined',
    nextStage: null,
    btnClass: 'bg-stone-100 text-stone-400 cursor-not-allowed',
  },
};

export default function AsaMariaAgentFeePage() {
  const navigate = useNavigate();

  const [agentAccounts, setAgentAccounts] = useState({});
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [pinAction, setPinAction] = useState(null);

  const [newForm, setNewForm] = useState({
    agentAccountId: '',
    type: 'Sales Commission',
    property: '',
    requestedAmount: '',
    notes: '',
  });

  const loadAgentLedger = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await fetchAgentFeeLedgerApi();
      const accounts = res.agentAccounts || {};
      setAgentAccounts(accounts);
      setRequests(res.requests || []);
      const firstId = Object.keys(accounts)[0] || '';
      setSelectedAgentId((prev) => (prev && accounts[prev] ? prev : firstId));
      setNewForm((prev) => ({
        ...prev,
        agentAccountId:
          prev.agentAccountId && accounts[prev.agentAccountId] ? prev.agentAccountId : firstId,
      }));
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message || err.message || 'Failed to load Agent Fee Ledger.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAgentLedger();
  }, [loadAgentLedger]);

  const handleAdvanceStage = (req, nextStage) => {
    if (!nextStage) return;
    const agent = agentAccounts[req.agentAccountId];
    setPinAction({
      kind: 'STAGE',
      title:
        nextStage === 'PAID'
          ? 'Authorize Agent Payout'
          : nextStage === 'REJECTED'
          ? 'Decline Withdrawal Request'
          : 'Move to In Progress',
      confirmLabel:
        nextStage === 'PAID' ? 'Mark Paid' : nextStage === 'REJECTED' ? 'Decline' : 'Confirm',
      details: [
        { label: 'Request ID', value: req.id },
        { label: 'Agent', value: agent?.name || 'Agent' },
        { label: 'Amount', value: NGN(req.requestedAmount) },
      ],
      run: async (pin) => {
        await updateFinancePayoutStageApi(req.id, nextStage, pin);
        await loadAgentLedger();
      },
    });
  };

  const handleNewRequest = (e) => {
    e.preventDefault();
    const amount = Number(newForm.requestedAmount);
    const agent = agentAccounts[newForm.agentAccountId];
    if (!agent || !amount || !newForm.property) return;

    if (amount > agent.totalAvailableBalance) {
      alert(
        `Requested amount exceeds ${agent.name}'s available balance (${NGN(
          agent.totalAvailableBalance
        )}).`
      );
      return;
    }

    setPinAction({
      kind: 'CREATE',
      title: 'Log Agent Withdrawal',
      confirmLabel: 'Create Request',
      details: [
        { label: 'Agent', value: agent.name },
        { label: 'Type', value: newForm.type },
        { label: 'Amount', value: NGN(amount) },
      ],
      run: async (pin) => {
        await createFinancePayoutApi(
          {
            streamId: 'agent-fee',
            beneficiaryId: newForm.agentAccountId,
            feeType: newForm.type,
            propertyRef: newForm.property,
            requestedAmount: amount,
            notes: newForm.notes || 'Agent commission withdrawal request',
          },
          pin
        );
        setSelectedAgentId(newForm.agentAccountId);
        setNewForm((prev) => ({ ...prev, property: '', requestedAmount: '', notes: '' }));
        setIsNewModalOpen(false);
        await loadAgentLedger();
      },
    });
  };

  const agentList = Object.values(agentAccounts);
  const activeAgent = agentAccounts[selectedAgentId] || agentList[0] || null;

  const totalAllAgentsAvailable = agentList.reduce((sum, a) => sum + a.totalAvailableBalance, 0);
  const totalAllAgentsPaid = agentList.reduce((sum, a) => sum + a.totalPaidToAgent, 0);

  const filteredRequests = requests.filter((r) => {
    const matchesStage = stageFilter === 'ALL' || r.stage === stageFilter;
    const agent = agentAccounts[r.agentAccountId];
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      r.id.toLowerCase().includes(q) ||
      r.property.toLowerCase().includes(q) ||
      (agent && agent.name.toLowerCase().includes(q));
    return matchesStage && matchesSearch;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <p className="text-stone-600 font-bold animate-pulse">Loading Agent Commission Ledger...</p>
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
              Agent Fee & Commission Disbursements
            </h1>
            <p className="text-stone-400 text-sm mt-1">
              Review agent withdrawal permission requests, inspect balances, and confirm payouts
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadAgentLedger}
              className="bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold text-sm px-4 py-3 rounded-lg transition cursor-pointer"
            >
              ↻ Refresh
            </button>
            <button
              onClick={() => setIsNewModalOpen(true)}
              className="bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm px-5 py-3 rounded-lg transition cursor-pointer"
            >
              + Log Agent Withdrawal
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-8">
        {errorMsg && (
          <div className="bg-rose-50 border border-rose-300 text-rose-900 px-4 py-3 rounded-xl text-sm font-semibold">
            {errorMsg}
          </div>
        )}

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-stone-500 font-semibold">
              Total Agent Escrow Available (All Agents)
            </p>
            <p className="text-2xl font-extrabold text-stone-900 mt-2">
              {NGN(totalAllAgentsAvailable)}
            </p>
            <p className="text-xs text-stone-500 mt-1">Total uncleared agent balances</p>
          </div>

          <div className="bg-white border border-emerald-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-emerald-800 font-semibold">
              Cumulative Paid to Agents
            </p>
            <p className="text-2xl font-extrabold text-emerald-900 mt-2">
              {NGN(totalAllAgentsPaid)}
            </p>
            <p className="text-xs text-stone-500 mt-1">Lifetime settled commissions</p>
          </div>

          <div className="bg-white border border-amber-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs uppercase tracking-wider text-amber-800 font-semibold">
              Pending Withdrawal Permissions
            </p>
            <p className="text-2xl font-extrabold text-amber-900 mt-2">
              {requests.filter((r) => r.stage === 'INITIATED' || r.stage === 'IN_PROGRESS').length}{' '}
              Pending
            </p>
            <p className="text-xs text-stone-500 mt-1">Awaiting Finance confirmation</p>
          </div>
        </section>

        {activeAgent && (
          <section className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-stone-200">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-700">
                  Agent Account Ledger Inspector
                </span>
                <h2 className="text-lg font-bold text-stone-900 mt-0.5">
                  Individual Agent Balance & Payout Profile
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Select Agent:
                </label>
                <select
                  value={selectedAgentId}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                  className="text-sm font-semibold border border-stone-300 rounded-lg px-4 py-2.5 bg-[#FAF8F5] focus:outline-none focus:border-stone-900"
                >
                  {agentList.map((ag) => (
                    <option key={ag.id} value={ag.id}>
                      {ag.name} ({ag.agencyName})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
              <div className="lg:col-span-5 bg-[#FAF8F5] border border-stone-200 rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-extrabold text-stone-900">{activeAgent.name}</h3>
                    <p className="text-xs text-stone-500 font-medium">{activeAgent.agencyName}</p>
                  </div>
                  <span className="text-xs font-mono bg-stone-900 text-amber-300 px-2.5 py-1 rounded">
                    {activeAgent.id.slice(-6).toUpperCase()}
                  </span>
                </div>

                <div className="pt-2 border-t border-stone-200 text-xs space-y-1.5 text-stone-700">
                  <p>
                    <span className="font-bold text-stone-900">Email:</span> {activeAgent.email}
                  </p>
                  <p>
                    <span className="font-bold text-stone-900">Phone:</span> {activeAgent.phone}
                  </p>
                  <p>
                    <span className="font-bold text-stone-900">Settlement Bank:</span>{' '}
                    {activeAgent.bankName} —{' '}
                    <span className="font-mono">{activeAgent.accountNumber}</span>
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                      Total Paid to Agent (Settled)
                    </span>
                    <p className="text-3xl font-extrabold text-emerald-950 mt-3">
                      {NGN(activeAgent.totalPaidToAgent)}
                    </p>
                  </div>
                  <p className="text-xs text-emerald-800 mt-4">
                    Verified transfers disbursed to {activeAgent.bankName}
                  </p>
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                      Total Available Balance
                    </span>
                    <p className="text-3xl font-extrabold text-amber-950 mt-3">
                      {NGN(activeAgent.totalAvailableBalance)}
                    </p>
                  </div>
                  <p className="text-xs text-amber-800 mt-4">
                    Pending Request Hold: {NGN(activeAgent.totalPendingBalance || 0)}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="bg-white border border-stone-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-6 border-b border-stone-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-stone-900">Agent Withdrawal Requests Ledger</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Confirm payment to deduct from the agent&apos;s balance and mark their wallet settled
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                placeholder="Search agent, property, ref..."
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
                <option value="REJECTED">Declined</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-100/80 border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-600 font-bold">
                  <th className="py-3.5 px-5">Request ID</th>
                  <th className="py-3.5 px-5">Agent & Bank Account</th>
                  <th className="py-3.5 px-5">Request Details</th>
                  <th className="py-3.5 px-5">Agent Balances</th>
                  <th className="py-3.5 px-5">Requested Payout</th>
                  <th className="py-3.5 px-5">Stage</th>
                  <th className="py-3.5 px-5 text-right">Workflow Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-sm">
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-10 text-center text-stone-500">
                      No agent withdrawal requests found.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((req) => {
                    const agent = agentAccounts[req.agentAccountId];
                    const st = STAGE_CONFIG[req.stage] || STAGE_CONFIG.INITIATED;
                    const isSelected = req.agentAccountId === selectedAgentId;

                    return (
                      <tr
                        key={req.id}
                        onClick={() => setSelectedAgentId(req.agentAccountId)}
                        className={`transition cursor-pointer ${
                          isSelected ? 'bg-amber-50/50' : 'hover:bg-[#FAF8F5]'
                        }`}
                      >
                        <td className="py-4 px-5">
                          <span className="font-mono font-bold text-stone-900">{req.id}</span>
                          <p className="text-xs text-stone-500 mt-0.5">{req.date}</p>
                        </td>

                        <td className="py-4 px-5">
                          <p className="font-bold text-stone-900">{agent?.name || 'Agent'}</p>
                          <p className="text-xs text-stone-500 mt-0.5">
                            {agent?.bankName} • {agent?.accountNumber}
                          </p>
                        </td>

                        <td className="py-4 px-5">
                          <span className="text-xs font-bold text-stone-700 bg-stone-100 px-2 py-0.5 rounded">
                            {req.type}
                          </span>
                          <p className="text-xs text-stone-600 mt-1 font-medium">{req.notes}</p>
                        </td>

                        <td className="py-4 px-5 text-xs">
                          <p className="text-emerald-800 font-semibold">
                            Paid: {NGN(agent?.totalPaidToAgent || 0)}
                          </p>
                          <p className="text-amber-900 font-bold mt-0.5">
                            Avail: {NGN(agent?.totalAvailableBalance || 0)}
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
                          className="py-4 px-5 text-right space-x-2"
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

                          {st.nextStage && (
                            <button
                              onClick={() => handleAdvanceStage(req, 'REJECTED')}
                              className="text-xs font-bold px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer"
                            >
                              Decline
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-stone-200">
              <h3 className="text-lg font-bold text-stone-900">Log New Agent Withdrawal</h3>
              <button
                onClick={() => setIsNewModalOpen(false)}
                className="text-stone-400 hover:text-stone-900 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleNewRequest} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                  Select Agent Account
                </label>
                <select
                  value={newForm.agentAccountId}
                  onChange={(e) => setNewForm({ ...newForm, agentAccountId: e.target.value })}
                  className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
                >
                  {agentList.map((ag) => (
                    <option key={ag.id} value={ag.id}>
                      {ag.name} — Available: {NGN(ag.totalAvailableBalance)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Commission Type
                  </label>
                  <select
                    value={newForm.type}
                    onChange={(e) => setNewForm({ ...newForm, type: e.target.value })}
                    className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
                  >
                    <option value="Sales Commission">Sales Commission</option>
                    <option value="Rental Lease Fee">Rental Lease Fee</option>
                    <option value="Shortlet Host Split">Shortlet Host Split</option>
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
                    placeholder="500000"
                    value={newForm.requestedAmount}
                    onChange={(e) => setNewForm({ ...newForm, requestedAmount: e.target.value })}
                    className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                  Property Reference
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., 4-Bed Terrace Duplex, Ikoyi"
                  value={newForm.property}
                  onChange={(e) => setNewForm({ ...newForm, property: e.target.value })}
                  className="w-full border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                  Treasury Notes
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


