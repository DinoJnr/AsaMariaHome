import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Wrench,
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
  RefreshCw,
  AlertTriangle,
  Loader2,
  Phone,
  Mail,
  ShieldCheck,
  AlertCircle,
  Check,
  XCircle,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  getAdminPropertyCareOverviewApi,
  adminReviewTicketApi,
  adminDispatchSpecialistApi,
} from '../../api/maintenance/maintenance.api';

/* -------------------------------------------------------------------------- */
/*  CONFIG                                                                    */
/* -------------------------------------------------------------------------- */

const TRADE_LABEL = {
  plumbing: 'Plumbing & Pipework',
  electrical: 'Electrical & Lighting',
  hvac: 'HVAC & Appliances',
  carpentry: 'Carpentry, Doors & Locks',
  sanitation: 'Compound Sanitation',
  general: 'General Property Maintenance',
};

const AVAILABILITY_STYLE = {
  available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  busy: 'bg-amber-50 text-amber-700 border-amber-200',
  unavailable: 'bg-slate-100 text-slate-500 border-slate-200',
};

const URGENCY_STYLE = {
  URGENT: 'bg-rose-50 text-rose-700 border-rose-200',
  HIGH: 'bg-amber-50 text-amber-700 border-amber-200',
  NORMAL: 'bg-blue-50 text-blue-700 border-blue-200',
};

/* -------------------------------------------------------------------------- */
/*  DATA LAYER (talks to maintenance.api.js)                                  */
/* -------------------------------------------------------------------------- */

const apiMessage = (err, fallback) =>
  err?.response?.data?.message || err?.message || fallback;

const normalizeSpecialist = (s) => {
  const primary = (s.tradeKey || 'general').toLowerCase();
  const keys =
    Array.isArray(s.tradeKeys) && s.tradeKeys.length
      ? s.tradeKeys.map((k) => k.toLowerCase())
      : [primary];

  return {
    id: s.id ?? s._id,
    name: s.name || s.companyName || s.leadTechnician,
    leadTechnician: s.leadTechnician || s.name || '',
    tradeKey: primary,
    tradeKeys: keys,
    category: s.category || s.serviceCategory || 'General Maintenance',
    phone: s.phone || '',
    email: s.email || '',
    areas: s.areas?.length ? s.areas : ['Lekki', 'Victoria Island', 'Ikoyi', 'Ikeja'],
    dutyStatus: s.dutyStatus || 'Available',
    availability: s.availability || 'available', // 'available' | 'busy' | 'unavailable'
    activeJobs: s.activeJobs ?? 0,
    maxJobs: s.maxJobs ?? 5,
    rating: s.rating ?? 4.9,
    completedJobs: s.completedJobs ?? 0,
    verified: Boolean(s.verified),
  };
};

const normalizeTicket = (t) => ({
  id: t._id,
  ticketId: t.ticketId,
  jobId: t.jobId,
  assignmentId: t.assignmentId || t.jobId,
  status: t.status,
  tenantName: t.tenantName || 'Verified Tenant',
  tenantPhone: t.tenantPhone || '',
  tenantEmail: t.tenantEmail || '',
  propertyTitle: t.propertyTitle || 'Residential Apartment',
  propertyAddress: t.propertyAddress || 'Lagos, Nigeria',
  tradeKey: (t.tradeKey || 'general').toLowerCase(),
  issueCategory: t.issueCategory || 'General Maintenance',
  urgency: t.urgency || 'NORMAL',
  priority: t.priority || t.urgency || 'NORMAL',
  description: t.description || '',
  photos: t.tenantFaultPhotos || [],
  cautionBalance: t.activity?.cautionFee ?? 0,
  dateSubmitted: t.createdAt ? new Date(t.createdAt).toLocaleDateString() : '',
  dateAccepted: t.acceptedByAdminAt
    ? new Date(t.acceptedByAdminAt).toLocaleDateString()
    : '',
  assignedSpecialistId: t.assignedWorker?._id || t.assignedWorker || null,
  assignedDate: t.dispatchedAt
    ? new Date(t.dispatchedAt).toISOString().split('T')[0]
    : '',
  scheduledDate: t.scheduledDate || '',
  adminNote: t.adminNote || '',
});

async function fetchPropertyCareQueue() {
  try {
    const res = await getAdminPropertyCareOverviewApi();
    return {
      specialists: (res.specialists || []).map(normalizeSpecialist),
      tickets: (res.tickets || []).map(normalizeTicket),
    };
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not load maintenance requests & registered specialists.'));
  }
}

/* -------------------------------------------------------------------------- */
/*  HELPERS                                                                   */
/* -------------------------------------------------------------------------- */

const naira = (n) => `₦${Math.round(Number(n) || 0).toLocaleString()}`;
const hasCapacity = (s) => s.activeJobs < s.maxJobs;
const isAssignable = (s) => s.availability !== 'unavailable' && hasCapacity(s);

/**
 * Scores how well a registered field specialist fits a maintenance request.
 * Returns { score, reasons } so the admin sees the best match first.
 */
function matchSpecialist(s, ticket) {
  const reasons = [];
  let score = 0;

  if (ticket.tradeKey && (s.tradeKeys.includes(ticket.tradeKey) || s.tradeKey === ticket.tradeKey)) {
    score += 55;
    reasons.push(TRADE_LABEL[ticket.tradeKey] || s.category);
  } else if (s.tradeKey === 'general') {
    score += 20;
    reasons.push('General property care');
  }

  const areaHit = s.areas.find((a) =>
    ticket.propertyAddress.toLowerCase().includes(a.toLowerCase())
  );
  if (areaHit) {
    score += 35;
    reasons.push(`Covers ${areaHit}`);
  }

  const load = s.activeJobs / (s.maxJobs || 5);
  score += Math.round((1 - load) * 20);
  if (load <= 0.5) reasons.push('Light active workload');

  score += Math.round((s.rating || 4.9) * 2);
  return { score, reasons };
}

/* -------------------------------------------------------------------------- */
/*  COMPONENT                                                                 */
/* -------------------------------------------------------------------------- */

export function AsaMariaAssignServiceAgent() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('incoming'); // 'incoming' | 'pending' | 'dispatched'
  const [searchTerm, setSearchTerm] = useState('');
  const [tickets, setTickets] = useState([]);

  // Specialists (loaded from Workforce database)
  const [specialists, setSpecialists] = useState([]);
  const [loadState, setLoadState] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [loadError, setLoadError] = useState('');

  // Assignment / Reassignment Modal
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [modalMode, setModalMode] = useState('DISPATCH'); // 'DISPATCH' | 'REASSIGN'
  const [selectedId, setSelectedId] = useState('');
  const [note, setNote] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [priority, setPriority] = useState('NORMAL');
  const [availableOnly, setAvailableOnly] = useState(true);
  const [firmSearch, setFirmSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewingId, setReviewingId] = useState('');
  const [submitError, setSubmitError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoadState('loading');
    setLoadError('');
    try {
      const { specialists: firms, tickets: ticketList } = await fetchPropertyCareQueue();
      setSpecialists(firms);
      setTickets(ticketList);
      setLoadState('ready');
    } catch (err) {
      setLoadError(err.message);
      setLoadState('error');
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const specialistById = useMemo(
    () => Object.fromEntries(specialists.map((s) => [s.id, s])),
    [specialists]
  );

  /* ----------------------------- LIST FILTERING ---------------------------- */

  const incomingTickets = useMemo(
    () => tickets.filter((t) => t.status === 'SUBMITTED'),
    [tickets]
  );

  const pendingDispatchTickets = useMemo(
    () => tickets.filter((t) => t.status === 'ACCEPTED_AWAITING_DISPATCH'),
    [tickets]
  );

  const dispatchedTickets = useMemo(
    () =>
      tickets.filter((t) =>
        [
          'DISPATCHED_PENDING_WORKER',
          'ON_SITE_INSPECTION',
          'QUOTED_PENDING_MATERIAL_PAY',
          'MATERIAL_FUNDED_PURCHASING',
          'EXECUTING_WORK',
          'AWAITING_ADMIN_SIGN_OFF',
        ].includes(t.status)
      ),
    [tickets]
  );

  const awaitingPartnerAcceptCount = useMemo(
    () => dispatchedTickets.filter((t) => t.status === 'DISPATCHED_PENDING_WORKER').length,
    [dispatchedTickets]
  );

  const currentList = useMemo(() => {
    const source =
      activeTab === 'incoming'
        ? incomingTickets
        : activeTab === 'pending'
        ? pendingDispatchTickets
        : dispatchedTickets;

    const q = searchTerm.toLowerCase();
    if (!q) return source;

    return source.filter((t) => {
      const workerName = specialistById[t.assignedSpecialistId]?.name || '';
      return (
        t.tenantName.toLowerCase().includes(q) ||
        t.ticketId.toLowerCase().includes(q) ||
        t.propertyTitle.toLowerCase().includes(q) ||
        t.propertyAddress.toLowerCase().includes(q) ||
        t.issueCategory.toLowerCase().includes(q) ||
        workerName.toLowerCase().includes(q)
      );
    });
  }, [
    activeTab,
    incomingTickets,
    pendingDispatchTickets,
    dispatchedTickets,
    searchTerm,
    specialistById,
  ]);

  /* ------------------------- MODAL: RANKED SPECIALISTS --------------------- */

  const rankedSpecialists = useMemo(() => {
    if (!selectedTicket) return [];
    const q = firmSearch.toLowerCase();
    const requiredTrade = (selectedTicket.tradeKey || '').toLowerCase();

    return specialists
      .filter((s) => s.verified)
      .filter((s) => !requiredTrade || s.tradeKeys.includes(requiredTrade))
      .map((s) => ({ s, ...matchSpecialist(s, selectedTicket) }))
      .filter(({ s }) => (availableOnly ? isAssignable(s) : true))
      .filter(
        ({ s }) =>
          s.name.toLowerCase().includes(q) ||
          s.leadTechnician.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.areas.some((a) => a.toLowerCase().includes(q))
      )
      .sort((a, b) => {
        const aOk = isAssignable(a.s) ? 1 : 0;
        const bOk = isAssignable(b.s) ? 1 : 0;
        return bOk - aOk || b.score - a.score;
      });
  }, [specialists, selectedTicket, availableOnly, firmSearch]);

  const topPickId = rankedSpecialists.find(({ s }) => isAssignable(s))?.s.id;
  const selectedSpecialist = specialistById[selectedId];

  const openModal = (ticket, mode = 'DISPATCH') => {
    setSelectedTicket(ticket);
    setModalMode(mode);
    setSelectedId('');
    setNote(ticket.adminNote || '');
    setPriority(ticket.urgency || ticket.priority || 'NORMAL');
    setScheduledDate(ticket.scheduledDate || new Date().toISOString().split('T')[0]);
    setFirmSearch('');
    setAvailableOnly(true);
    setSubmitError('');
  };

  const closeModal = () => {
    if (submitting) return;
    setSelectedTicket(null);
    setSelectedId('');
  };

  /* -------------------------------- ACTIONS -------------------------------- */

  const handleReviewDecision = async (ticketId, decision) => {
    setReviewingId(ticketId);
    try {
      await adminReviewTicketApi(ticketId, decision);
      await loadOverview();
      if (decision === 'ACCEPT') {
        setActiveTab('pending');
      }
    } catch (err) {
      alert(apiMessage(err, 'Could not update request decision.'));
    } finally {
      setReviewingId('');
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedSpecialist || !selectedTicket) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      await adminDispatchSpecialistApi(selectedTicket.id, {
        workerId: selectedSpecialist.id,
        priority,
        scheduledDate,
        adminNote: note,
      });

      await loadOverview();
      setSelectedTicket(null);
      setSelectedId('');
      setActiveTab('dispatched');
    } catch (err) {
      setSubmitError(apiMessage(err, 'Dispatch failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  /* --------------------------------- RENDER -------------------------------- */

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
            Property Care Administration Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
            Maintenance Requests & Agent Dispatch
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
            Verify incoming residential tenant fault reports, confirm caution escrow coverage, and match each request with an available registered field specialist.
          </p>
        </div>

        <div className="flex flex-wrap bg-slate-100 p-1 rounded-2xl self-start lg:self-auto border border-slate-200 gap-1">
          <button
            onClick={() => setActiveTab('incoming')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'incoming'
                ? 'bg-white text-rose-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Incoming ({incomingTickets.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('pending')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'pending'
                ? 'bg-white text-brand-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Ready to Dispatch ({pendingDispatchTickets.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('dispatched')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'dispatched'
                ? 'bg-white text-emerald-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Dispatched ({dispatchedTickets.length})</span>
          </button>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="flex sm:grid sm:grid-cols-4 gap-5 overflow-x-auto snap-x snap-mandatory pb-4 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        <StatCard
          label="Total maintenance queue"
          value={incomingTickets.length + pendingDispatchTickets.length + dispatchedTickets.length}
          hint="Active residential care tickets"
          icon={<Layers className="w-4 h-4 text-brand-600" />}
          labelClass="text-slate-400"
        />
        <StatCard
          label="Needs review / dispatch"
          value={incomingTickets.length + pendingDispatchTickets.length}
          hint="Awaiting acceptance or specialist"
          icon={<Clock className="w-4 h-4 text-amber-500" />}
          labelClass="text-amber-500"
        />
        <StatCard
          label="Awaiting specialist accept"
          value={awaitingPartnerAcceptCount}
          hint="Sent to Field Worker Portal"
          icon={<Wrench className="w-4 h-4 text-blue-500" />}
          labelClass="text-blue-500"
        />
        <StatCard
          label="Specialists available"
          value={specialists.filter(isAssignable).length}
          hint="Verified in Super Base & open"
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
          placeholder="Search by tenant name, ticket ID, apartment address, fault category, or specialist..."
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
            onClick={loadOverview}
            className="flex items-center gap-1.5 font-bold underline underline-offset-2"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* TICKET LIST */}
      <div className="space-y-4">
        {currentList.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-3xl border border-slate-200 space-y-3">
            <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No maintenance tickets found</h3>
            <p className="text-xs text-slate-500">
              {activeTab === 'incoming'
                ? 'No new tenant fault reports awaiting review.'
                : activeTab === 'pending'
                ? 'Every accepted request already has a field specialist assigned.'
                : 'No dispatched work orders match your search.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {currentList.map((ord) => {
              const agent = specialistById[ord.assignedSpecialistId];
              const isAwaitingWorker = ord.status === 'DISPATCHED_PENDING_WORKER';

              return (
                <div
                  key={ord.id}
                  className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 hover:border-brand-300 shadow-sm hover:shadow-md transition-all flex flex-col lg:flex-row lg:items-start justify-between gap-6"
                >
                  {/* LEFT: REQUEST & TENANT INFO */}
                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {ord.ticketId}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-md border uppercase ${
                          URGENCY_STYLE[ord.urgency] || URGENCY_STYLE.NORMAL
                        }`}
                      >
                        {ord.urgency}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                        {TRADE_LABEL[ord.tradeKey] || ord.issueCategory}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        Submitted {ord.dateSubmitted}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base truncate">
                        {ord.issueCategory} — {ord.propertyTitle}
                      </h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 shrink-0" /> {ord.propertyAddress}
                      </p>
                    </div>

                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-xl p-3">
                      "{ord.description}"
                    </p>

                    {ord.photos?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {ord.photos.map((url, idx) => (
                          <a
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="block w-14 h-14 rounded-xl overflow-hidden border border-slate-200 hover:border-brand-500"
                          >
                            <img
                              src={url}
                              alt="Tenant fault"
                              className="w-full h-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1 text-xs">
                      <div>
                        <span className="text-[10px] font-mono uppercase text-slate-400 block">
                          Tenant
                        </span>
                        <span className="font-bold text-slate-800 block truncate">
                          {ord.tenantName}
                        </span>
                        <span className="text-[10px] text-slate-400 block truncate">
                          {ord.tenantPhone}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono uppercase text-slate-400 block">
                          Caution Escrow Pool
                        </span>
                        <span className="font-black text-emerald-700">
                          {naira(ord.cautionBalance)}
                        </span>
                        <span className="text-[10px] text-slate-400 block">Available cover</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono uppercase text-slate-400 block">
                          Work Order ID
                        </span>
                        <span className="font-mono font-bold text-slate-800 block">
                          {ord.assignmentId}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {ord.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT: ACTION / STATUS */}
                  <div className="lg:w-80 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-100">
                    {activeTab === 'incoming' && (
                      <div className="space-y-2.5">
                        <button
                          onClick={() => handleReviewDecision(ord.id, 'ACCEPT')}
                          disabled={reviewingId === ord.id}
                          className="w-full px-5 py-3 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-2xl text-xs font-bold shadow-lg shadow-brand-600/30 transition-all flex items-center justify-center gap-2"
                        >
                          <Check className="w-4 h-4" />
                          <span>Accept & Proceed to Dispatch</span>
                        </button>
                        <button
                          onClick={() => handleReviewDecision(ord.id, 'REJECT')}
                          disabled={reviewingId === ord.id}
                          className="w-full px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Decline Request</span>
                        </button>
                      </div>
                    )}

                    {activeTab === 'pending' && (
                      <button
                        onClick={() => openModal(ord, 'DISPATCH')}
                        disabled={loadState !== 'ready'}
                        className="w-full px-6 py-3 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-2xl text-xs font-bold shadow-lg shadow-brand-600/30 transition-all flex items-center justify-center gap-2"
                      >
                        {loadState === 'loading' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Wrench className="w-4 h-4" />
                        )}
                        <span>
                          {loadState === 'loading' ? 'Loading specialists...' : 'Assign service agent'}
                        </span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    )}

                    {activeTab === 'dispatched' && (
                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono font-bold uppercase text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Assigned specialist
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                isAwaitingWorker
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {isAwaitingWorker ? 'Awaiting accept' : 'Accepted & active'}
                            </span>
                          </div>

                          <p className="text-xs font-extrabold text-slate-900 mt-1">
                            {agent?.name ?? 'Unknown specialist'}
                          </p>
                          <span className="text-[10px] text-slate-400 block">
                            Dispatched on {ord.assignedDate} • Visit {ord.scheduledDate}
                          </span>

                          {(agent?.phone || agent?.email) && (
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              {agent.phone && (
                                <a
                                  href={`tel:${agent.phone}`}
                                  className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold flex items-center gap-1.5"
                                >
                                  <Phone className="w-3 h-3" /> {agent.phone}
                                </a>
                              )}
                              {agent.email && (
                                <a
                                  href={`mailto:${agent.email}`}
                                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1.5"
                                >
                                  <Mail className="w-3 h-3" /> Email
                                </a>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="border-t border-slate-200 pt-3 flex flex-col gap-2">
                          <button
                            onClick={() => openModal(ord, 'REASSIGN')}
                            className="w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                          >
                            <RefreshCw className="w-3.5 h-3.5 text-brand-600" />
                            <span>Reassign specialist</span>
                          </button>

                          {!isAwaitingWorker && (
                            <button
                              onClick={() => navigate('/confirmed')}
                              className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                            >
                              <span>Confirmed Assignments</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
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

      {/* ASSIGNMENT MODAL (Built in Legal Assign Modal Style) */}
      {selectedTicket && (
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
              <h2 className="text-xl font-black text-slate-900">
                {modalMode === 'REASSIGN' ? 'Reassign service agent' : 'Assign service agent'}
              </h2>
              <p className="text-xs text-slate-500">
                Choose a Super Base verified{' '}
                <strong className="text-slate-800">
                  {TRADE_LABEL[selectedTicket.tradeKey] || selectedTicket.issueCategory}
                </strong>{' '}
                specialist to inspect and resolve{' '}
                <strong className="text-slate-800">{selectedTicket.ticketId}</strong>.
              </p>
            </div>

            {/* ORDER SUMMARY */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2 text-xs">
              <Row label="Issue" value={selectedTicket.issueCategory} />
              <Row label="Property" value={selectedTicket.propertyTitle} />
              <Row label="Location" value={selectedTicket.propertyAddress} />
              <Row
                label="Tenant"
                value={`${selectedTicket.tenantName} (${selectedTicket.tenantPhone})`}
              />
              <Row
                label="Caution escrow balance"
                value={naira(selectedTicket.cautionBalance)}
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
                    placeholder="Search by specialist, trade, or area..."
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

              {/* SPECIALIST LIST */}
              <div className="space-y-2" role="radiogroup" aria-label="Field service specialists">
                {rankedSpecialists.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-6 border border-dashed border-slate-200 rounded-2xl">
                    {specialists.filter(
                      (s) => s.verified && s.tradeKeys.includes(selectedTicket.tradeKey)
                    ).length === 0
                      ? `No verified ${
                          TRADE_LABEL[selectedTicket.tradeKey] || selectedTicket.issueCategory
                        } specialists are listed in Super Base yet.`
                      : 'No specialists match your search. Clear the search or untick "Available only".'}
                  </p>
                )}

                {rankedSpecialists.map(({ s, reasons }) => {
                  const assignable = isAssignable(s);
                  const selected = selectedId === s.id;
                  return (
                    <label
                      key={s.id}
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
                          name="specialist"
                          value={s.id}
                          disabled={!assignable}
                          checked={selected}
                          onChange={() => setSelectedId(s.id)}
                          className="mt-1 text-brand-600 focus:ring-brand-500"
                        />
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xs font-extrabold text-slate-900">{s.name}</p>
                            {s.id === topPickId && (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-brand-700 bg-brand-50 border border-brand-200 px-2 py-0.5 rounded-md">
                                <Sparkles className="w-3 h-3" /> Best match
                              </span>
                            )}
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border capitalize ${
                                AVAILABILITY_STYLE[s.availability] || AVAILABILITY_STYLE.available
                              }`}
                            >
                              {!hasCapacity(s) && s.availability !== 'unavailable'
                                ? 'At capacity'
                                : s.dutyStatus || s.availability}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                            <span className="font-semibold text-slate-700">{s.category}</span>
                            <span className="flex items-center gap-1">
                              <Star className="w-3 h-3 text-amber-500" /> {s.rating} (
                              {s.completedJobs} jobs)
                            </span>
                            <span>
                              {s.activeJobs}/{s.maxJobs} active jobs
                            </span>
                          </div>

                          {(s.phone || s.email) && (
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                              {s.phone && (
                                <a
                                  href={`tel:${s.phone}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="flex items-center gap-1 font-semibold hover:text-brand-600"
                                >
                                  <Phone className="w-3 h-3" /> {s.phone}
                                </a>
                              )}
                              {s.email && (
                                <a
                                  href={`mailto:${s.email}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="flex items-center gap-1 hover:text-brand-600 truncate"
                                >
                                  <Mail className="w-3 h-3" /> {s.email}
                                </a>
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap gap-1.5">
                            {s.areas.map((a) => (
                              <span
                                key={a}
                                className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md"
                              >
                                {a}
                              </span>
                            ))}
                          </div>

                          {assignable && reasons.length > 0 && (
                            <p className="text-[11px] text-emerald-700">
                              Why: {reasons.join(', ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* DISPATCH DETAILS */}
              {selectedSpecialist && (
                <div className="space-y-4 border-t border-slate-100 pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                      <label className="text-xs font-bold text-slate-800 block">
                        Site inspection date
                      </label>
                      <input
                        type="date"
                        value={scheduledDate}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-500"
                      />
                    </div>
                  </div>

                  {/* WHAT HAPPENS NEXT */}
                  <div className="bg-brand-50/60 border border-brand-200 rounded-2xl p-4 text-xs space-y-1">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-brand-600" />
                      Caution Escrow Dispatch Summary
                    </p>
                    <p className="text-slate-600">
                      <strong>{selectedSpecialist.name}</strong> will inspect the property, submit an itemized materials + workmanship quotation, and await your verification call with{' '}
                      <strong>{selectedTicket.tenantName}</strong> before material funds are disbursed from the{' '}
                      <strong>{naira(selectedTicket.cautionBalance)}</strong> caution escrow pool.
                    </p>
                  </div>
                </div>
              )}

              {/* NOTE */}
              <div className="space-y-1.5">
                <label htmlFor="assign-note" className="text-xs font-bold text-slate-800 block">
                  Instruction for the specialist{' '}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="assign-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Anything the specialist should know before arriving on-site"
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
                  <span>
                    {submitting
                      ? 'Assigning...'
                      : modalMode === 'REASSIGN'
                      ? 'Reassign agent'
                      : 'Assign agent'}
                  </span>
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
      <span
        className={`font-bold text-right ${
          accent ? 'text-brand-600 font-extrabold' : 'text-slate-800'
        }`}
      >
        {value}
      </span>
    </div>
  );
}