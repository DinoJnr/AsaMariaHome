import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  Users,
  ShieldAlert,
  Wrench,
  Mail,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Sparkles,
  Percent,
} from 'lucide-react';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal'; // adjust path if needed
import {
  fetchPropertyCautionLedgersApi,
  executePropertyCautionDeductionApi,
} from '../../api/financeApi/finance.api';

const NGN = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(amount || 0);

export default function PropertyLedgerManager() {
  const [properties, setProperties] = useState([]);
  const [providers, setProviders] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [deductionMode, setDeductionMode] = useState('SHARED');
  const [targetTenantId, setTargetTenantId] = useState('');
  const [pinAction, setPinAction] = useState(null);

  // Form Inputs
  const [billAmount, setBillAmount] = useState('');
  const [serviceDescription, setServiceDescription] = useState('');
  const [targetGmail, setTargetGmail] = useState('');
  const [feedback, setFeedback] = useState(null);

  const loadPropertyLedgers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchPropertyCautionLedgersApi();
      const propsList = res.properties || [];
      setProperties(propsList);
      setProviders(res.providers || {});
      setSelectedPropertyId((prev) =>
        prev && propsList.some((p) => p.id === prev) ? prev : propsList[0]?.id || ''
      );
    } catch (err) {
      console.error('Error loading property caution ledgers:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPropertyLedgers();
  }, [loadPropertyLedgers]);

  const activeProperty = properties.find((p) => p.id === selectedPropertyId) || properties[0] || null;
  const tenants = activeProperty?.tenants || [];

  const totalPropertyCautionPool = tenants.reduce((sum, t) => sum + t.cautionFee, 0);

  const numericBill = Number(billAmount) || 0;
  const clientPlatformFee = numericBill * 0.025;
  const providerPlatformFee = numericBill * 0.025;
  const totalTenantCharge = numericBill + clientPlatformFee;
  const netProviderCredit = numericBill - providerPlatformFee;

  const tenantCount = tenants.length || 1;
  const perTenantShare = deductionMode === 'SHARED' ? totalTenantCharge / tenantCount : totalTenantCharge;

  const matchedProvider = providers[targetGmail.trim().toLowerCase()];

  const openModal = (mode, tenantId = '') => {
    setDeductionMode(mode);
    setTargetTenantId(tenantId);
    setBillAmount('');
    setServiceDescription('');
    setTargetGmail('');
    setFeedback(null);
    setModalOpen(true);
  };

  const handleExecuteDeduction = (e) => {
    e.preventDefault();
    if (!activeProperty || numericBill <= 0) {
      setFeedback({ type: 'error', text: 'Enter a valid invoice amount greater than ₦0.' });
      return;
    }

    if (!matchedProvider) {
      setFeedback({
        type: 'error',
        text: `Gmail "${targetGmail}" is not registered to any verified service provider, agent, or legal counsel.`,
      });
      return;
    }

    if (deductionMode === 'SHARED') {
      const insufficientTenant = tenants.find((t) => t.cautionFee < perTenantShare);
      if (insufficientTenant) {
        setFeedback({
          type: 'error',
          text: `Insufficient Caution Balance: ${insufficientTenant.name} (${insufficientTenant.unit}) only has ${NGN(insufficientTenant.cautionFee)}, but needs ${NGN(perTenantShare)}.`,
        });
        return;
      }
    } else {
      const tenant = tenants.find((t) => t.id === targetTenantId);
      if (!tenant || tenant.cautionFee < totalTenantCharge) {
        setFeedback({
          type: 'error',
          text: `Insufficient Caution Balance: ${tenant?.name} only has ${NGN(tenant?.cautionFee || 0)}, but needs ${NGN(totalTenantCharge)}.`,
        });
        return;
      }
    }

    setPinAction({
      title: 'Authorize Caution Deduction',
      confirmLabel: 'Deduct & Credit',
      details: [
        { label: 'Mode', value: deductionMode === 'SHARED' ? `Shared (${tenants.length} units)` : 'Single Tenant' },
        { label: 'Provider', value: matchedProvider.name },
        { label: 'Total Debit', value: NGN(totalTenantCharge) },
        { label: 'Provider Credit', value: NGN(netProviderCredit) },
      ],
      run: async (pin) => {
        await executePropertyCautionDeductionApi(
          {
            propertyId: activeProperty.id,
            deductionMode,
            targetActivityId: targetTenantId,
            billAmount: numericBill,
            serviceDescription,
            targetGmail: targetGmail.trim().toLowerCase(),
          },
          pin
        );
        setModalOpen(false);
        await loadPropertyLedgers();
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <p className="text-stone-600 font-bold animate-pulse">
          Loading Property Rentals & Caution Ledgers...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 font-sans pb-16">
      <header className="bg-stone-950 text-[#FAF8F5] border-b border-stone-800 px-6 lg:px-10 py-6">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-[0.2em]">
              <Building2 className="w-4 h-4" />
              <span>Multi-Unit Caution Escrow & Service Settlement</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight mt-1">
              Property Rentals & Caution Fee Deductions
            </h1>
            <p className="text-stone-400 text-sm mt-1">
              Manage compound-wide shared expenses or single-tenant damages with automatic 2.5% + 2.5% fee splitting
            </p>
          </div>

          {properties.length > 0 && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <select
                value={selectedPropertyId}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
                className="bg-stone-900 text-white border border-stone-700 rounded-xl px-4 py-2.5 text-sm font-bold focus:outline-none focus:border-amber-400"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>

              <button
                onClick={() => openModal('SHARED')}
                className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
              >
                <Users className="w-4 h-4" />
                Deduct Shared Compound Bill
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-8">
        {!activeProperty ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center">
            <p className="text-stone-600 font-bold">
              No active rental or short-let properties with caution escrow deposits found.
            </p>
          </div>
        ) : (
          <>
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  Selected Property
                </p>
                <h2 className="text-lg font-extrabold text-stone-900 mt-1">{activeProperty.name}</h2>
                <p className="text-xs text-stone-500 mt-1">{activeProperty.address}</p>
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  Active Tenants in Compound
                </p>
                <p className="text-2xl font-extrabold text-stone-900 mt-1">
                  {tenants.length} Tenants
                </p>
                <p className="text-xs text-emerald-700 font-semibold mt-1">
                  All units share common utility & compound bills equally (1/{tenants.length || 1} each)
                </p>
              </div>

              <div className="bg-stone-900 text-white border border-stone-800 rounded-2xl p-5 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Total Combined Caution Escrow
                </p>
                <p className="text-2xl font-extrabold text-white mt-1">
                  {NGN(totalPropertyCautionPool)}
                </p>
                <p className="text-xs text-stone-400 mt-1">
                  Locked in AsaMaria Caution Vault across all units
                </p>
              </div>
            </section>

            <section className="bg-white border border-stone-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-6 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-stone-900">
                    Unit-by-Unit Tenant Caution Ledgers
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Deduct a single tenant&apos;s damage repair directly from their specific caution deposit
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-stone-100/80 border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-600 font-bold">
                      <th className="py-3.5 px-5">Unit & Tenant</th>
                      <th className="py-3.5 px-5">Tenancy Status</th>
                      <th className="py-3.5 px-5">Available Caution Fee</th>
                      <th className="py-3.5 px-5 text-right">Individual Unit Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 text-sm">
                    {tenants.map((tenant) => (
                      <tr key={tenant.id} className="hover:bg-[#FAF8F5] transition">
                        <td className="py-4 px-5">
                          <span className="text-xs font-bold bg-stone-900 text-amber-300 px-2 py-0.5 rounded">
                            {tenant.unit}
                          </span>
                          <p className="font-bold text-stone-900 mt-1">{tenant.name}</p>
                          <p className="text-xs text-stone-500">{tenant.email}</p>
                        </td>

                        <td className="py-4 px-5">
                          {tenant.leaseStatus === 'ACTIVE' ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-emerald-100 text-emerald-900 px-2.5 py-1 rounded-full">
                              <Lock className="w-3 h-3" /> Active Tenancy (Ends {tenant.leaseEnd})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-amber-100 text-amber-900 px-2.5 py-1 rounded-full">
                              <AlertTriangle className="w-3 h-3" /> Expired Hold ({tenant.leaseEnd})
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-5">
                          <p className="text-base font-extrabold text-stone-900">
                            {NGN(tenant.cautionFee)}
                          </p>
                          <p className="text-[11px] text-stone-500">Remaining Caution Deposit</p>
                        </td>

                        <td className="py-4 px-5 text-right">
                          <button
                            onClick={() => openModal('SINGLE', tenant.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 px-3.5 py-2 rounded-lg transition cursor-pointer"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            Deduct Tenant Damage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>

      {modalOpen && activeProperty && (
        <div className="fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-stone-200">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-700">
                  {deductionMode === 'SHARED'
                    ? `Shared Compound Split (${tenants.length} Units)`
                    : 'Single Tenant Damage Deduction'}
                </span>
                <h3 className="text-lg font-extrabold text-stone-900 mt-0.5">
                  {deductionMode === 'SHARED'
                    ? `Split Bill Across All Tenants in ${activeProperty.name}`
                    : `Deduct from ${tenants.find((t) => t.id === targetTenantId)?.name}`}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-stone-400 hover:text-stone-900 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            {feedback && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                {feedback.text}
              </div>
            )}

            <form onSubmit={handleExecuteDeduction} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                  Work / Utility Description
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    deductionMode === 'SHARED'
                      ? 'e.g., Compound Borehole Pump Replacement & Servicing'
                      : 'e.g., Broken Living Room Sliding Glass Door Replacement'
                  }
                  value={serviceDescription}
                  onChange={(e) => setServiceDescription(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                    Base Service Invoice (NGN)
                  </label>
                  <input
                    type="number"
                    min="100"
                    required
                    placeholder="100000"
                    value={billAmount}
                    onChange={(e) => setBillAmount(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1 flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-amber-700" />
                    Distinct Provider Gmail
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="provider@gmail.com"
                    value={targetGmail}
                    onChange={(e) => setTargetGmail(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
              </div>

              {targetGmail.trim() !== '' && (
                <div
                  className={`p-3.5 rounded-xl border text-xs ${
                    matchedProvider
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  {matchedProvider ? (
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                          Verified Account: {matchedProvider.name}
                        </p>
                        <p className="text-emerald-800 mt-0.5">
                          Settlement Bank: {matchedProvider.bank}
                        </p>
                      </div>
                      <span className="font-mono font-bold">
                        Wallet: {NGN(matchedProvider.balance)}
                      </span>
                    </div>
                  ) : (
                    <p className="font-semibold flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                      No verified provider matches &ldquo;{targetGmail}&rdquo;.
                    </p>
                  )}
                </div>
              )}

              {numericBill > 0 && (
                <div className="bg-stone-950 text-stone-200 rounded-xl p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between text-amber-400 font-bold uppercase tracking-wider pb-2 border-b border-stone-800">
                    <span className="flex items-center gap-1.5">
                      <Percent className="w-3.5 h-3.5" /> AsaMaria Dual 2.5% Fee Breakdown
                    </span>
                    <span>Base: {NGN(numericBill)}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-stone-400">
                      Client / Tenant Debit (+2.5% Service Fee):
                    </span>
                    <span className="font-bold text-rose-400">{NGN(totalTenantCharge)}</span>
                  </div>

                  {deductionMode === 'SHARED' && (
                    <div className="flex justify-between pl-3 border-l-2 border-amber-500">
                      <span className="text-amber-300">
                        Split Equally Across {tenants.length} Tenants:
                      </span>
                      <span className="font-extrabold text-amber-300">
                        {NGN(perTenantShare)} / tenant
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span className="text-stone-400">
                      Provider Net Wallet Credit (-2.5% Platform Fee):
                    </span>
                    <span className="font-bold text-emerald-400">{NGN(netProviderCredit)}</span>
                  </div>

                  <div className="flex justify-between pt-2 border-t border-stone-800 text-stone-300">
                    <span>AsaMaria Combined Platform Revenue (5.0%):</span>
                    <span className="font-bold text-white">
                      {NGN(clientPlatformFee + providerPlatformFee)}
                    </span>
                  </div>
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 text-sm font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-bold bg-stone-950 hover:bg-stone-800 text-white rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Deduct Caution & Credit Gmail Account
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
