import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Scale,
  UserCheck,
  Search,
  CheckCircle2,
  Clock,
  ChevronRight,
  Briefcase,
  X,
  Send,
  MapPin,
  Star,
  Sparkles,
  Percent,
  Handshake,
  RefreshCw,
  AlertTriangle,
  Loader2,
  Phone,
  Mail,
  FileSearch,
} from 'lucide-react';
import {
  getLegalRequestsApi,
  getLegalCounselsApi,
  assignLegalCounselApi,
  recordAgreedRateApi,
  DEFAULT_LEGAL_PERCENT,
  MIN_LEGAL_PERCENT,
} from '../../api/legal/Assignlegalapi';

/* -------------------------------------------------------------------------- */
/*  CONFIG                                                                    */
/* -------------------------------------------------------------------------- */

// Platform-wide default legal fee (% of property amount). Each practitioner
// can have their own standard rate and a lowest rate they will accept.
const PLATFORM_STANDARD_RATE = DEFAULT_LEGAL_PERCENT; // 9

// Which specialty tag best fits each order category.
const CATEGORY_SPECIALTY = {
  Rent: 'rentals',
  'Short-Let': 'rentals',
  Buy: 'sales',
};

const SPECIALTY_LABEL = {
  rentals: 'Rentals & Leases',
  sales: 'Property Sales & Deeds',
  commercial: 'Commercial',
  general: 'General Real Estate',
};

/* -------------------------------------------------------------------------- */
/*  DATA LAYER (talks to assignLegalApi.js)                                   */
/* -------------------------------------------------------------------------- */

const apiMessage = (err, fallback) => err?.response?.data?.message || err?.message || fallback;

// LegalCounsel documents -> the shape this page renders. Missing fields get safe defaults
// so a counsel who has not filled in their profile yet still shows up.
const normalizePractitioner = (c) => ({
  id: c.id ?? c._id,
  name: c.firmName || c.name,
  contactName: c.name,
  phone: c.phone || '',
  email: c.email || '',
  specialties: c.specialties?.length ? c.specialties : ['general'],
  areas: c.areas || [],
  availability: c.availability || 'available', // 'available' | 'busy' | 'unavailable'
  activeCases: c.activeCases ?? 0,
  maxCases: c.maxCases ?? 10,
  standardRate: c.standardRate ?? PLATFORM_STANDARD_RATE,
  minRate: c.minRate ?? MIN_LEGAL_PERCENT,
  rating: c.rating ?? 0,
  completedCases: c.completedCases ?? 0,
});

const normalizeOrder = (o) => ({ ...o, id: o.id ?? o._id });

async function fetchPractitioners() {
  try {
    const res = await getLegalCounselsApi();
    return (res.data || []).map(normalizePractitioner);
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not load registered legal practitioners.'));
  }
}

async function fetchOrders() {
  try {
    const res = await getLegalRequestsApi();
    return (res.data || []).map(normalizeOrder);
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not load legal requests.'));
  }
}

/* -------------------------------------------------------------------------- */
/*  HELPERS                                                                   */
/* -------------------------------------------------------------------------- */

const naira = (n) => `₦${Math.round(n).toLocaleString()}`;
const feeAt = (amount, rate) => (amount * rate) / 100;
const hasCapacity = (p) => p.activeCases < p.maxCases;
const isAssignable = (p) => p.availability !== 'unavailable' && hasCapacity(p);

/**
 * Scores how well a practitioner fits an order so the admin sees the best
 * options first. Returns { score, reasons } where reasons explain the score.
 */
function matchPractitioner(p, order) {
  const reasons = [];
  let score = 0;

  const areaHit = p.areas.find((a) =>
    order.propertyLocation.toLowerCase().includes(a.toLowerCase())
  );
  if (areaHit) {
    score += 40;
    reasons.push(`Covers ${areaHit}`);
  }

  const wanted = CATEGORY_SPECIALTY[order.category];
  if (p.specialties.includes(wanted)) {
    score += 30;
    reasons.push(SPECIALTY_LABEL[wanted]);
  } else if (p.specialties.includes('general')) {
    score += 15;
    reasons.push('General practice');
  }

  // Lighter caseload scores higher.
  const load = p.activeCases / p.maxCases;
  score += Math.round((1 - load) * 20);
  if (load <= 0.5) reasons.push('Light caseload');

  score += Math.round(p.rating * 2); // up to ~10
  return { score, reasons };
}

const AVAILABILITY_STYLE = {
  available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  busy: 'bg-amber-50 text-amber-700 border-amber-200',
  unavailable: 'bg-slate-100 text-slate-500 border-slate-200',
};

const NEGOTIATION_LABEL = {
  not_started: 'Not started',
  in_progress: 'Negotiating',
  agreed: 'Rate agreed',
};

/* -------------------------------------------------------------------------- */
/*  COMPONENT                                                                 */
/* -------------------------------------------------------------------------- */

export function AsaMariaAdminBuildHomeAssignAdmin() {
  const [activeTab, setActiveTab] = useState('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [orders, setOrders] = useState([]);

  // Practitioners (loaded from the database)
  const [practitioners, setPractitioners] = useState([]);
  const [loadState, setLoadState] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [loadError, setLoadError] = useState('');

  // Assignment modal
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedId, setSelectedId] = useState('');
  const [note, setNote] = useState('');
  const [jobType, setJobType] = useState('DIRECTIVE'); // 'DIRECTIVE' | 'TITLE_SEARCH'
  const [rate, setRate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('NORMAL');
  const [docType, setDocType] = useState('');
  const [flatAmount, setFlatAmount] = useState('');
  const [titleNumber, setTitleNumber] = useState('');
  const [titleType, setTitleType] = useState('');
  const [registryLocation, setRegistryLocation] = useState('');
  const [availableOnly, setAvailableOnly] = useState(true);
  const [firmSearch, setFirmSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Inline "record agreed rate" state, keyed by order id
  const [rateInputs, setRateInputs] = useState({});
  const [rateErrors, setRateErrors] = useState({});

  const loadPractitioners = useCallback(async () => {
    setLoadState('loading');
    setLoadError('');
    try {
      const [firms, orderList] = await Promise.all([fetchPractitioners(), fetchOrders()]);
      setPractitioners(firms);
      setOrders(orderList);
      setLoadState('ready');
    } catch (err) {
      setLoadError(err.message);
      setLoadState('error');
    }
  }, []);

  useEffect(() => {
    loadPractitioners();
  }, [loadPractitioners]);

  const practitionerById = useMemo(
    () => Object.fromEntries(practitioners.map((p) => [p.id, p])),
    [practitioners]
  );

  /* ----------------------------- LIST FILTERING ---------------------------- */

  const filteredOrders = orders.filter((ord) => {
    const q = searchTerm.toLowerCase();
    return (
      ord.status === activeTab &&
      (ord.clientName.toLowerCase().includes(q) ||
        (ord.activityId || '').toLowerCase().includes(q) ||
        ord.propertyTitle.toLowerCase().includes(q))
    );
  });

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const assignedCount = orders.filter((o) => o.status === 'assigned').length;
  const negotiatingCount = orders.filter(
    (o) => o.negotiation?.status === 'in_progress'
  ).length;

  /* --------------------------- MODAL: RANKED FIRMS ------------------------- */

  const rankedPractitioners = useMemo(() => {
    if (!selectedOrder) return [];
    const q = firmSearch.toLowerCase();
    return practitioners
      .map((p) => ({ p, ...matchPractitioner(p, selectedOrder) }))
      .filter(({ p }) => (availableOnly ? isAssignable(p) : true))
      .filter(
        ({ p }) =>
          p.name.toLowerCase().includes(q) ||
          p.areas.some((a) => a.toLowerCase().includes(q))
      )
      .sort((a, b) => {
        // Assignable firms always come before unassignable ones.
        const aOk = isAssignable(a.p) ? 1 : 0;
        const bOk = isAssignable(b.p) ? 1 : 0;
        return bOk - aOk || b.score - a.score;
      });
  }, [practitioners, selectedOrder, availableOnly, firmSearch]);

  const topPickId = rankedPractitioners.find(({ p }) => isAssignable(p))?.p.id;
  const selectedPractitioner = practitionerById[selectedId];

  const openModal = (order) => {
    setSelectedOrder(order);
    setSelectedId('');
    setNote('');
    setJobType('DIRECTIVE');
    setRate('');
    setDueDate('');
    setPriority('NORMAL');
    setDocType('');
    setFlatAmount('');
    setTitleNumber('');
    setTitleType('');
    setRegistryLocation(order.propertyLocation || '');
    setFirmSearch('');
    setAvailableOnly(true);
    setSubmitError('');
  };

  const closeModal = () => {
    if (submitting) return;
    setSelectedOrder(null);
    setSelectedId('');
  };

  /* -------------------------------- ACTIONS -------------------------------- */

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedPractitioner || !selectedOrder) return;

    const isTitle = jobType === 'TITLE_SEARCH';
    const pct = Number(rate);
    if (!isTitle && (Number.isNaN(pct) || pct < selectedPractitioner.minRate || pct > selectedPractitioner.standardRate)) {
      setSubmitError(`Rate must be between ${selectedPractitioner.minRate}% and ${selectedPractitioner.standardRate}% for this firm.`);
      return;
    }
    if (isTitle && !(Number(flatAmount) > 0)) {
      setSubmitError('Enter the flat fee for the title search.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      // Server creates the directive (status PENDING_ACCEPTANCE) at the rate chosen here,
      // marks the order assigned, and notifies the counsel.
      await assignLegalCounselApi({
        activityId: selectedOrder.id,
        counselId: selectedPractitioner.id,
        kind: jobType,
        ...(isTitle ? { flatAmount: Number(flatAmount), titleNumber, titleType, registryLocation } : { totalPercent: pct }),
        note,
        priority,
        ...(dueDate ? { dueDate } : {}),
        ...(docType.trim() ? { docType: docType.trim() } : {}),
      });

      // Update the order and bump the firm's caseload locally.
      setOrders((prev) =>
        prev.map((o) =>
          o.id === selectedOrder.id
            ? {
                ...o,
                status: 'assigned',
                assignedPractitionerId: selectedPractitioner.id,
                assignedDate: new Date().toISOString().split('T')[0],
                negotiation: { status: 'in_progress', agreedRate: null },
              }
            : o
        )
      );
      setPractitioners((prev) =>
        prev.map((p) =>
          p.id === selectedPractitioner.id ? { ...p, activeCases: p.activeCases + 1 } : p
        )
      );
      setSelectedOrder(null);
      setSelectedId('');
    } catch (err) {
      setSubmitError(apiMessage(err, 'Assignment failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordRate = async (order, practitioner) => {
    const value = parseFloat(rateInputs[order.id]);
    const min = practitioner.minRate;
    const max = practitioner.standardRate;

    if (Number.isNaN(value) || value < min || value > max) {
      setRateErrors((prev) => ({
        ...prev,
        [order.id]: `Enter a rate between ${min}% and ${max}%.`,
      }));
      return;
    }
    setRateErrors((prev) => ({ ...prev, [order.id]: '' }));

    try {
      await recordAgreedRateApi(order.id, value);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id ? { ...o, negotiation: { status: 'agreed', agreedRate: value } } : o
        )
      );
    } catch (err) {
      setRateErrors((prev) => ({ ...prev, [order.id]: apiMessage(err, 'Request failed. Please try again.') }));
    }
  };

  /* --------------------------------- RENDER -------------------------------- */

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
            Legal Administration Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
            Assign Legal Agents
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-xl">
            Match each completed rental or purchase with an available registered legal
            practitioner. The client then negotiates the legal fee directly with them.
          </p>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-2xl self-start sm:self-auto border border-slate-200">
          <button
            onClick={() => setActiveTab('pending')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'pending'
                ? 'bg-white text-brand-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Pending ({pendingCount})</span>
          </button>
          <button
            onClick={() => setActiveTab('assigned')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'assigned'
                ? 'bg-white text-emerald-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Assigned ({assignedCount})</span>
          </button>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="flex sm:grid sm:grid-cols-4 gap-5 overflow-x-auto snap-x snap-mandatory pb-4 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        <StatCard
          label="Total legal queue"
          value={orders.length}
          hint="Purchases and rentals needing legal"
          icon={<Scale className="w-4 h-4 text-brand-600" />}
          labelClass="text-slate-400"
        />
        <StatCard
          label="Needs assignment"
          value={pendingCount}
          hint="Waiting for an agent"
          icon={<Clock className="w-4 h-4 text-amber-500" />}
          labelClass="text-amber-500"
        />
        <StatCard
          label="Negotiating fee"
          value={negotiatingCount}
          hint="Client and agent are talking rates"
          icon={<Handshake className="w-4 h-4 text-blue-500" />}
          labelClass="text-blue-500"
        />
        <StatCard
          label="Agents available"
          value={practitioners.filter(isAssignable).length}
          hint="Registered and open to new cases"
          icon={<UserCheck className="w-4 h-4 text-emerald-500" />}
          labelClass="text-emerald-500"
        />
      </div>

      {/* SEARCH */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by client name, order ID, or property..."
          className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 shadow-sm transition-all"
        />
      </div>

      {/* LOAD ERROR BANNER */}
      {loadState === 'error' && (
        <div className="flex items-center justify-between gap-3 bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-xs">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {loadError}
          </span>
          <button
            onClick={loadPractitioners}
            className="flex items-center gap-1.5 font-bold underline underline-offset-2"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* ORDER LIST */}
      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-3xl border border-slate-200 space-y-3">
            <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No transactions found</h3>
            <p className="text-xs text-slate-500">
              {activeTab === 'pending'
                ? 'Every paid order already has a legal agent.'
                : 'No assigned orders match your search.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredOrders.map((ord) => {
              const agent = practitionerById[ord.assignedPractitionerId];
              const standardRate = agent?.standardRate ?? PLATFORM_STANDARD_RATE;
              const neg = ord.negotiation;

              return (
                <div
                  key={ord.id}
                  className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 hover:border-brand-300 shadow-sm hover:shadow-md transition-all flex flex-col lg:flex-row lg:items-start justify-between gap-6"
                >
                  {/* LEFT: ORDER INFO */}
                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {ord.activityId || ord.id}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-md uppercase ${
                          ord.category === 'Buy'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {ord.category}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        Paid on {ord.datePaid}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base truncate">
                        {ord.propertyTitle}
                      </h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {ord.propertyLocation}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1 text-xs">
                      <div>
                        <span className="text-[10px] font-mono uppercase text-slate-400 block">Client</span>
                        <span className="font-bold text-slate-800 block truncate">{ord.clientName}</span>
                        <span className="text-[10px] text-slate-400 block truncate">{ord.clientPhone}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono uppercase text-slate-400 block">Property amount</span>
                        <span className="font-black text-slate-900">{naira(ord.amountPaid)}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono uppercase text-slate-400 block">
                          {neg?.status === 'agreed' ? 'Agreed legal fee' : 'Standard legal fee'}
                        </span>
                        <span className="font-extrabold text-brand-600">
                          {naira(
                            feeAt(ord.amountPaid, neg?.status === 'agreed' ? neg.agreedRate : standardRate)
                          )}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          at {neg?.status === 'agreed' ? neg.agreedRate : standardRate}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT: ACTION / STATUS */}
                  <div className="lg:w-80 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-100">
                    {ord.status === 'pending' ? (
                      <button
                        onClick={() => openModal(ord)}
                        disabled={loadState !== 'ready'}
                        className="w-full px-6 py-3 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-2xl text-xs font-bold shadow-lg shadow-brand-600/30 transition-all flex items-center justify-center gap-2"
                      >
                        {loadState === 'loading' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Scale className="w-4 h-4" />
                        )}
                        <span>{loadState === 'loading' ? 'Loading agents...' : 'Assign legal agent'}</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                        <div>
                          <span className="text-[10px] font-mono font-bold uppercase text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Assigned agent
                          </span>
                          <p className="text-xs font-extrabold text-slate-900 mt-1">
                            {agent?.name ?? 'Unknown practitioner'}
                          </p>
                          <span className="text-[10px] text-slate-400">Assigned on {ord.assignedDate}</span>
                          {(agent?.phone || agent?.email) && (
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              {agent.phone && (
                                <a href={`tel:${agent.phone}`} className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold flex items-center gap-1.5">
                                  <Phone className="w-3 h-3" /> {agent.phone}
                                </a>
                              )}
                              {agent.email && (
                                <a href={`mailto:${agent.email}`} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1.5">
                                  <Mail className="w-3 h-3" /> Email
                                </a>
                              )}
                            </div>
                          )}
                        </div>

                        {/* NEGOTIATION TRACKER */}
                        <div className="border-t border-slate-200 pt-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold uppercase text-slate-500 flex items-center gap-1">
                              <Percent className="w-3 h-3" /> Fee negotiation
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                neg?.status === 'agreed'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                              }`}
                            >
                              {NEGOTIATION_LABEL[neg?.status ?? 'not_started']}
                            </span>
                          </div>

                          {neg?.status === 'agreed' ? (
                            <p className="text-xs text-slate-700">
                              Settled at <strong>{neg.agreedRate}%</strong>, down from {standardRate}%. Client saves{' '}
                              <strong>{naira(feeAt(ord.amountPaid, standardRate - neg.agreedRate))}</strong>.
                            </p>
                          ) : agent ? (
                            <div className="space-y-2">
                              <p className="text-[11px] text-slate-500">
                                Starts at {agent.standardRate}%. {agent.name.split(' ')[0]} accepts as low as{' '}
                                {agent.minRate}%.
                              </p>
                              <div className="flex gap-2">
                                <input
                                  type="number"
                                  step="0.1"
                                  min={agent.minRate}
                                  max={agent.standardRate}
                                  value={rateInputs[ord.id] ?? ''}
                                  onChange={(e) =>
                                    setRateInputs((prev) => ({ ...prev, [ord.id]: e.target.value }))
                                  }
                                  placeholder="Agreed %"
                                  className="w-24 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                                />
                                <button
                                  onClick={() => handleRecordRate(ord, agent)}
                                  className="flex-1 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all"
                                >
                                  Record agreed rate
                                </button>
                              </div>
                              {rateErrors[ord.id] && (
                                <p className="text-[11px] text-red-600">{rateErrors[ord.id]}</p>
                              )}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ASSIGNMENT MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl relative">
            <button
              onClick={closeModal}
              aria-label="Close"
              className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100 transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h2 className="text-xl font-black text-slate-900">Assign legal agent</h2>
              <p className="text-xs text-slate-500">
                Choose who handles the agreement for{' '}
                <strong className="text-slate-800">{selectedOrder.activityId || selectedOrder.id}</strong>. The client sees their
                contact details and can call to agree the fee.
              </p>
            </div>

            {/* ORDER SUMMARY */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2 text-xs">
              <Row label="Property" value={selectedOrder.propertyTitle} />
              <Row label="Location" value={selectedOrder.propertyLocation} />
              <Row label="Client" value={`${selectedOrder.clientName} (${selectedOrder.clientPhone})`} />
              <Row
                label={`Standard fee (${PLATFORM_STANDARD_RATE}%)`}
                value={naira(feeAt(selectedOrder.amountPaid, PLATFORM_STANDARD_RATE))}
                accent
              />
            </div>

            <form onSubmit={handleAssign} className="space-y-4">
              {/* FILTERS */}
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={firmSearch}
                    onChange={(e) => setFirmSearch(e.target.value)}
                    placeholder="Search by firm or area..."
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={availableOnly}
                    onChange={(e) => setAvailableOnly(e.target.checked)}
                    className="rounded text-brand-600 focus:ring-brand-500"
                  />
                  Available only
                </label>
              </div>

              {/* PRACTITIONER LIST */}
              <div className="space-y-2" role="radiogroup" aria-label="Legal practitioners">
                {rankedPractitioners.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-6 border border-dashed border-slate-200 rounded-2xl">
                    {practitioners.length === 0
                      ? 'No active, verified legal practitioners are registered yet. Approve a counsel account first.'
                      : 'No practitioners match. Clear the search or untick "Available only".'}
                  </p>
                )}

                {rankedPractitioners.map(({ p, reasons }) => {
                  const assignable = isAssignable(p);
                  const selected = selectedId === p.id;
                  return (
                    <label
                      key={p.id}
                      className={`block p-4 border rounded-2xl transition-all ${
                        !assignable
                          ? 'opacity-60 cursor-not-allowed bg-slate-50 border-slate-200'
                          : selected
                          ? 'cursor-pointer border-brand-600 bg-brand-50/50 ring-1 ring-brand-600/20'
                          : 'cursor-pointer border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="practitioner"
                          value={p.id}
                          disabled={!assignable}
                          checked={selected}
                          onChange={() => {
                            setSelectedId(p.id);
                            setRate(String(p.standardRate));
                          }}
                          className="mt-1 text-brand-600 focus:ring-brand-500"
                        />
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xs font-extrabold text-slate-900">{p.name}</p>
                            {p.id === topPickId && (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-brand-700 bg-brand-50 border border-brand-200 px-2 py-0.5 rounded-md">
                                <Sparkles className="w-3 h-3" /> Best match
                              </span>
                            )}
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border capitalize ${
                                AVAILABILITY_STYLE[p.availability]
                              }`}
                            >
                              {!hasCapacity(p) && p.availability !== 'unavailable'
                                ? 'At capacity'
                                : p.availability}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                            <span className="flex items-center gap-1">
                              <Star className="w-3 h-3 text-amber-500" /> {p.rating} ({p.completedCases} cases)
                            </span>
                            <span>
                              {p.activeCases}/{p.maxCases} active cases
                            </span>
                            <span>
                              Rate {p.standardRate}%, negotiable to {p.minRate}%
                            </span>
                          </div>

                          {(p.phone || p.email) && (
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                              {p.phone && (
                                <a href={`tel:${p.phone}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 font-semibold hover:text-brand-600">
                                  <Phone className="w-3 h-3" /> {p.phone}
                                </a>
                              )}
                              {p.email && (
                                <a href={`mailto:${p.email}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 hover:text-brand-600 truncate">
                                  <Mail className="w-3 h-3" /> {p.email}
                                </a>
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap gap-1.5">
                            {p.areas.map((a) => (
                              <span key={a} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                                {a}
                              </span>
                            ))}
                          </div>

                          {assignable && reasons.length > 0 && (
                            <p className="text-[11px] text-emerald-700">Why: {reasons.join(', ')}</p>
                          )}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* JOB DETAILS */}
              {selectedPractitioner && (
                <div className="space-y-4 border-t border-slate-100 pt-4">
                  <div className="flex gap-2">
                    {[
                      ['DIRECTIVE', 'Legal documentation', Scale],
                      ['TITLE_SEARCH', 'Title search', FileSearch],
                    ].map(([val, label, Icon]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setJobType(val)}
                        className={`flex-1 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                          jobType === val ? 'bg-brand-600 border-brand-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" /> {label}
                      </button>
                    ))}
                  </div>

                  {jobType === 'DIRECTIVE' ? (
                    <div className="space-y-1.5">
                      <label htmlFor="assign-rate" className="text-xs font-bold text-slate-800 block">
                        Legal fee rate (%){' '}
                        <span className="font-normal text-slate-400">
                          {selectedPractitioner.minRate}% to {selectedPractitioner.standardRate}% for this firm
                        </span>
                      </label>
                      <input
                        id="assign-rate"
                        type="number"
                        step="0.1"
                        min={selectedPractitioner.minRate}
                        max={selectedPractitioner.standardRate}
                        value={rate}
                        onChange={(e) => setRate(e.target.value)}
                        className="w-32 px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        ['Flat fee (₦)', flatAmount, setFlatAmount, 'number', '80000'],
                        ['Title number', titleNumber, setTitleNumber, 'text', 'e.g. LA/2024/0193'],
                        ['Title type', titleType, setTitleType, 'text', 'e.g. C of O, Deed'],
                        ['Registry location', registryLocation, setRegistryLocation, 'text', 'e.g. Alausa, Ikeja'],
                      ].map(([label, val, set, type, ph]) => (
                        <div key={label} className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-800 block">{label}</label>
                          <input
                            type={type}
                            value={val}
                            onChange={(e) => set(e.target.value)}
                            placeholder={ph}
                            className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-800 block">Priority</label>
                      <select
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-500"
                      >
                        <option value="NORMAL">Normal</option>
                        <option value="HIGH">High</option>
                        <option value="URGENT">Urgent</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-800 block">Due date</label>
                      <input
                        type="date"
                        value={dueDate}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-800 block">Document</label>
                      <input
                        type="text"
                        value={docType}
                        onChange={(e) => setDocType(e.target.value)}
                        placeholder="Auto"
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-500"
                      />
                    </div>
                  </div>

                  {/* WHAT THE CLIENT WILL SEE */}
                  <div className="bg-brand-50/60 border border-brand-200 rounded-2xl p-4 text-xs space-y-1">
                    <p className="font-bold text-slate-900">What the client will see</p>
                    {jobType === 'DIRECTIVE' ? (
                      <p className="text-slate-600">
                        Legal fee{' '}
                        <strong>{naira(feeAt(selectedOrder.amountPaid, Number(rate) || 0))}</strong> ({Number(rate) || 0}%).
                        They can call {selectedPractitioner.name} on{' '}
                        <strong>{selectedPractitioner.phone || 'the number on file'}</strong> to agree a lower rate, down to{' '}
                        {selectedPractitioner.minRate}% ({naira(feeAt(selectedOrder.amountPaid, selectedPractitioner.minRate))}).
                      </p>
                    ) : (
                      <p className="text-slate-600">
                        Flat fee <strong>{naira(Number(flatAmount) || 0)}</strong>. Flat-fee jobs have no negotiable rate.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* NOTE */}
              <div className="space-y-1.5">
                <label htmlFor="assign-note" className="text-xs font-bold text-slate-800 block">
                  Instruction for the agent <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="assign-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Anything the agent should know before contacting the client"
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 resize-none"
                />
              </div>

              {submitError && (
                <p className="text-xs text-red-600 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> {submitError}
                </p>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 py-3 rounded-2xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedId || submitting}
                  className="flex-1 py-3 rounded-2xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-brand-600/30 transition-all flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>{submitting ? 'Assigning...' : 'Assign agent'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}



function StatCard({ label, value, hint, icon, labelClass }) {
  return (
    <div className="flex-none w-[75vw] max-w-[260px] sm:w-auto snap-center bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-2">
      <div className="flex items-center justify-between">
        <span className={`text-[10px] font-mono font-bold uppercase ${labelClass}`}>{label}</span>
        {icon}
      </div>
      <p className="text-2xl font-black text-slate-900">{value}</p>
      <span className="text-[10px] text-slate-500">{hint}</span>
    </div>
  );
}

function Row({ label, value, accent }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-slate-500 shrink-0">{label}:</span>
      <span className={`font-bold text-right ${accent ? 'text-brand-600 font-extrabold' : 'text-slate-800'}`}>
        {value}
      </span>
    </div>
  );
}