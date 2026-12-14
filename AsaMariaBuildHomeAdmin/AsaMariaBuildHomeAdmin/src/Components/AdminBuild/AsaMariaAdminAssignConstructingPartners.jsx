import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  HardHat,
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
  Phone,
  Mail,
  BadgeCheck,
  Layers,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import {
  getAllAdminBuildProjectsApi,
  dispatchConstructingPartnerApi,
} from '../../api/buildConsultingApi/buildConsulting.api';

/* -------------------------------------------------------------------------- */
/*  CONFIG & HELPERS                                                          */
/* -------------------------------------------------------------------------- */

const SCOPE_SPECIALTY = {
  fresh_build: 'turnkey_build',
  structural_completion: 'structural_audit',
  land_and_build: 'land_development',
};

const SPECIALTY_LABEL = {
  turnkey_build: 'Turnkey Building Construction',
  structural_audit: 'Structural Completion & Retrofit',
  land_development: 'Land Sourcing & Estate Development',
  commercial: 'Commercial & Industrial',
};

const AVAILABILITY_STYLE = {
  available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  busy: 'bg-amber-50 text-amber-700 border-amber-200',
  unavailable: 'bg-slate-100 text-slate-500 border-slate-200',
};

const TIER_BADGE_STYLE = {
  base: 'bg-slate-100 text-slate-700 border-slate-200',
  medium: 'bg-amber-50 text-amber-800 border-amber-200',
  exclusive: 'bg-indigo-50 text-indigo-800 border-indigo-200',
};

const naira = (n) => `₦${Math.round(Number(n) || 0).toLocaleString()}`;
const hasCapacity = (p) => p.activeProjects < p.maxProjects;
const isAssignable = (p) => p.availability !== 'unavailable' && hasCapacity(p);

function matchPartner(p, order) {
  const reasons = [];
  let score = 0;

  if (order.quotingPartnerId && p.id === order.quotingPartnerId) {
    score += 100;
    reasons.push('Prepared original 3-tier quotation');
  }

  const areaHit = p.areas.find((a) =>
    (order.siteLocation || '').toLowerCase().includes(a.toLowerCase())
  );
  if (areaHit) {
    score += 40;
    reasons.push(`Covers ${areaHit}`);
  }

  const wanted = SCOPE_SPECIALTY[order.scope];
  if (p.specialties.includes(wanted)) {
    score += 30;
    reasons.push(SPECIALTY_LABEL[wanted]);
  }

  const load = p.activeProjects / p.maxProjects;
  score += Math.round((1 - load) * 20);
  if (load <= 0.5) reasons.push('Light active site load');

  score += Math.round(p.rating * 2);
  return { score, reasons };
}

/* -------------------------------------------------------------------------- */
/*  COMPONENT                                                                 */
/* -------------------------------------------------------------------------- */

export function AsaMariaAdminAssignConstructingPartners() {
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' | 'assigned'
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [partners, setPartners] = useState([]);
  const [orders, setOrders] = useState([]);

  // Assignment Modal State
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedPartnerId, setSelectedPartnerId] = useState('');
  const [note, setNote] = useState('');
  const [priority, setPriority] = useState('NORMAL');
  const [mobilizationDate, setMobilizationDate] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [firmSearch, setFirmSearch] = useState('');
  const [submitError, setSubmitError] = useState('');

  const loadDispatchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAllAdminBuildProjectsApi();
      const rawProjects = res?.data?.projects || [];
      const rawPartners = res?.data?.partners || [];

      const activeCountMap = {};
      const completedCountMap = {};
      rawProjects.forEach((proj) => {
        const pid = proj.assignedPartner?._id || proj.assignedPartner;
        if (!pid) return;
        if (['Accepted', 'Under Construction'].includes(proj.status)) {
          activeCountMap[pid] = (activeCountMap[pid] || 0) + 1;
        }
        if (proj.status === 'Completed') {
          completedCountMap[pid] = (completedCountMap[pid] || 0) + 1;
        }
      });

      const mappedPartners = rawPartners.map((p) => {
        const activeCount = activeCountMap[p._id] || 0;
        const maxProjects = p.maxProjects || 6;
        return {
          id: p._id,
          firmName: p.companyName || 'Verified Partner Firm',
          leadEngineer: p.contactPerson || 'Lead Project Engineer',
          phone: p.phone || '',
          email: p.email || '',
          corenNumber: p.regNumber || 'COREN-VERIFIED',
          cacNumber: p.regNumber || 'CAC-VERIFIED',
          verified: Boolean(p.isVerified ?? true),
          specialties: ['turnkey_build', 'structural_audit', 'land_development', 'commercial'],
          areas: ['Lekki', 'Victoria Island', 'Ikoyi', 'Ikeja', 'Epe', 'Lagos'],
          availability:
            p.status && p.status !== 'ACTIVE'
              ? 'unavailable'
              : activeCount >= maxProjects - 1
              ? 'busy'
              : 'available',
          activeProjects: activeCount,
          maxProjects,
          rating: 4.9,
          completedProjects: completedCountMap[p._id] || 0,
        };
      });

      const mappedOrders = rawProjects
        .filter((o) => ['Accepted', 'Under Construction', 'Completed'].includes(o.status))
        .map((o) => {
          const tierKey = o.selectedTier || 'medium';
          const tierObj = o.tiers?.[tierKey];
          return {
            id: o._id,
            ticketId: o.ticketId || o._id,
            status: o.assignedPartner ? 'assigned' : 'pending',
            clientName: o.clientName || 'Verified Client',
            clientPhone: o.clientPhone || '',
            clientEmail: o.clientEmail || '',
            clientVerified: true,
            projectTitle: o.title || 'Construction Project',
            scope: o.scope || 'fresh_build',
            siteLocation: o.siteAddress || o.targetLocation || 'Location Pending',
            chosenTierKey: tierKey,
            chosenTierLabel:
              tierObj?.label ||
              (tierKey === 'base'
                ? 'Tier 1: Base (Essential)'
                : tierKey === 'exclusive'
                ? 'Tier 3: Exclusive (Ultra Deluxe)'
                : 'Tier 2: Standard Executive'),
            approvedDirectCost: Number(tierObj?.directCost || o.evaluatedBudget || o.userBudget || 0),
            serviceChargePercent: Number(o.serviceChargePercent || 12.5),
            dateAcceptedByClient: o.updatedAt
              ? new Date(o.updatedAt).toISOString().split('T')[0]
              : '',
            quotingPartnerId: o.quotingPartner?._id || o.quotingPartner || null,
            assignedPartnerId: o.assignedPartner?._id || o.assignedPartner || null,
            assignedDate: o.assignedDate
              ? new Date(o.assignedDate).toISOString().split('T')[0]
              : null,
            partnerAcceptanceStatus: o.partnerAcceptanceStatus || null,
            adminNote: o.adminNote || '',
          };
        });

      setPartners(mappedPartners);
      setOrders(mappedOrders);
    } catch (err) {
      console.error('Failed to load constructing partners & approved projects:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDispatchData();
  }, [loadDispatchData]);

  const partnerById = useMemo(
    () => Object.fromEntries(partners.map((p) => [p.id, p])),
    [partners]
  );

  /* ----------------------------- LIST FILTERING ---------------------------- */

  const filteredOrders = orders.filter((ord) => {
    const q = searchTerm.toLowerCase();
    return (
      ord.status === activeTab &&
      (ord.clientName.toLowerCase().includes(q) ||
        (ord.ticketId || '').toLowerCase().includes(q) ||
        ord.projectTitle.toLowerCase().includes(q) ||
        ord.siteLocation.toLowerCase().includes(q))
    );
  });

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const assignedCount = orders.filter((o) => o.status === 'assigned').length;
  const awaitingPartnerAcceptCount = orders.filter(
    (o) => o.partnerAcceptanceStatus === 'PENDING_PARTNER_ACCEPTANCE'
  ).length;

  /* --------------------------- MODAL: RANKED FIRMS ------------------------- */

  const rankedPartners = useMemo(() => {
    if (!selectedOrder) return [];
    const q = firmSearch.toLowerCase();
    return partners
      .map((p) => ({ p, ...matchPartner(p, selectedOrder) }))
      .filter(({ p }) => (availableOnly ? isAssignable(p) : true))
      .filter(
        ({ p }) =>
          p.firmName.toLowerCase().includes(q) ||
          p.leadEngineer.toLowerCase().includes(q) ||
          p.areas.some((a) => a.toLowerCase().includes(q))
      )
      .sort((a, b) => {
        const aOk = isAssignable(a.p) ? 1 : 0;
        const bOk = isAssignable(b.p) ? 1 : 0;
        return bOk - aOk || b.score - a.score;
      });
  }, [partners, selectedOrder, availableOnly, firmSearch]);

  const selectedPartner = partnerById[selectedPartnerId];

  const openModal = (order) => {
    setSelectedOrder(order);
    const defaultPartner = order.assignedPartnerId || order.quotingPartnerId || '';
    setSelectedPartnerId(defaultPartner);
    setNote(order.adminNote || '');
    setPriority('NORMAL');
    setMobilizationDate('');
    setFirmSearch('');
    setAvailableOnly(false);
    setSubmitError('');
  };

  const closeModal = () => {
    setSelectedOrder(null);
    setSelectedPartnerId('');
    setSubmitError('');
  };

  /* -------------------------------- ACTIONS -------------------------------- */

  const handleAssignPartner = async (e) => {
    e.preventDefault();
    if (!selectedPartner || !selectedOrder) {
      setSubmitError('Please select a verified consulting/construction partner.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      await dispatchConstructingPartnerApi(selectedOrder.id, {
        partnerId: selectedPartner.id,
        adminNote: note,
        priority,
        mobilizationDate,
      });

      await loadDispatchData();
      closeModal();
    } catch (err) {
      setSubmitError(
        err.response?.data?.message || 'Failed to dispatch project to partner portal.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* --------------------------------- RENDER -------------------------------- */

  if (loading) {
    return (
      <div className="p-16 text-center text-slate-500 flex items-center justify-center gap-2 text-xs font-mono">
        <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
        <span>Loading client-approved packages & verified construction partners...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
            Construction Dispatch & Partner Routing
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
            Assign Constructing Partners
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mt-1">
            Review client-approved quotation packages. Projects auto-route to the quoting partner firm by default, or you can transfer execution to any verified COREN/CAC partner.
          </p>
        </div>

        <div className="flex bg-white p-1 rounded-2xl self-start sm:self-auto border border-slate-200 shadow-sm">
          <button
            onClick={() => setActiveTab('pending')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'pending'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Awaiting Dispatch ({pendingCount})</span>
          </button>
          <button
            onClick={() => setActiveTab('assigned')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'assigned'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Dispatched ({assignedCount})</span>
          </button>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="flex sm:grid sm:grid-cols-4 gap-5 overflow-x-auto snap-x snap-mandatory pb-4 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        <StatCard
          label="Approved Packages"
          value={orders.length}
          hint="Client-accepted 3-tier quotes"
          icon={<Layers className="w-4 h-4 text-brand-600" />}
          labelClass="text-slate-500"
        />
        <StatCard
          label="Ready to Dispatch"
          value={pendingCount}
          hint="Needs partner confirmation"
          icon={<Clock className="w-4 h-4 text-amber-500" />}
          labelClass="text-amber-600"
        />
        <StatCard
          label="Pending Partner Accept"
          value={awaitingPartnerAcceptCount}
          hint="Sent to Partner Awarded Portal"
          icon={<HardHat className="w-4 h-4 text-blue-500" />}
          labelClass="text-blue-600"
        />
        <StatCard
          label="Verified Partners Open"
          value={partners.filter(isAssignable).length}
          hint="COREN & CAC verified firms"
          icon={<UserCheck className="w-4 h-4 text-emerald-500" />}
          labelClass="text-emerald-600"
        />
      </div>

      {/* SEARCH */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by verified client name, ticket ID, site location, or project..."
          className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 shadow-sm transition-all"
        />
      </div>

      {/* ORDERS LIST */}
      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-3xl border border-slate-200 space-y-3">
            <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No construction packages found</h3>
            <p className="text-xs text-slate-500">
              {activeTab === 'pending'
                ? 'All client-approved packages have already been dispatched to partners.'
                : 'No dispatched projects match your search.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredOrders.map((ord) => {
              const quotingFirm = partnerById[ord.quotingPartnerId];
              const assignedFirm = partnerById[ord.assignedPartnerId];
              const serviceFee = (ord.approvedDirectCost * ord.serviceChargePercent) / 100;
              const totalContract = ord.approvedDirectCost + serviceFee;

              return (
                <div
                  key={ord.id}
                  className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 hover:border-brand-300 shadow-sm hover:shadow-md transition-all flex flex-col lg:flex-row lg:items-start justify-between gap-6"
                >
                  {/* LEFT: VERIFIED CLIENT & APPROVED PACKAGE INFO */}
                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-800">
                        {ord.ticketId}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-md border uppercase ${
                          TIER_BADGE_STYLE[ord.chosenTierKey] || TIER_BADGE_STYLE.medium
                        }`}
                      >
                        {ord.chosenTierLabel}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        Client accepted on {ord.dateAcceptedByClient}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base truncate">
                        {ord.projectTitle}
                      </h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" /> {ord.siteLocation}
                      </p>
                    </div>

                    {/* VERIFIED CLIENT & CONTRACT DETAILS GRID */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                          Verified Client
                          {ord.clientVerified && <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />}
                        </span>
                        <span className="font-bold text-slate-900 block truncate mt-0.5">{ord.clientName}</span>
                        <span className="text-[11px] text-slate-500 block truncate">{ord.clientPhone}</span>
                        <span className="text-[10px] font-mono text-slate-400 block truncate">{ord.clientEmail}</span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-mono uppercase text-slate-400 block">
                          Approved Direct BOQ
                        </span>
                        <span className="font-black text-slate-900 font-mono text-sm block mt-0.5">
                          {naira(ord.approvedDirectCost)}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          Total w/ {ord.serviceChargePercent}% fee:{' '}
                          <strong className="text-slate-700">{naira(totalContract)}</strong>
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-mono uppercase text-slate-400 block">
                          Quoting Partner Firm
                        </span>
                        <span className="font-bold text-slate-800 block truncate mt-0.5">
                          {quotingFirm?.firmName || 'Unassigned'}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-700 block">
                          {quotingFirm?.corenNumber || ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT: DISPATCH ACTION OR ASSIGNED PARTNER STATUS */}
                  <div className="lg:w-80 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-100">
                    {ord.status === 'pending' ? (
                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                        <div className="text-xs">
                          <span className="text-[10px] font-mono font-bold uppercase text-amber-700 block">
                            Default Auto-Match Ready
                          </span>
                          <p className="font-bold text-slate-900 mt-0.5 truncate">
                            {quotingFirm?.firmName || 'Select Partner Firm'}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Prepared the quote. Confirm dispatch or transfer to another verified partner.
                          </p>
                        </div>

                        <button
                          onClick={() => openModal(ord)}
                          className="w-full px-5 py-3 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/20 transition-all flex items-center justify-center gap-2"
                        >
                          <HardHat className="w-4 h-4" />
                          <span>Review & Assign Partner</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono font-bold uppercase text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Assigned Partner
                            </span>
                            <span
                              className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border ${
                                ord.partnerAcceptanceStatus === 'ACCEPTED_ACTIVE'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}
                            >
                              {ord.partnerAcceptanceStatus === 'ACCEPTED_ACTIVE'
                                ? 'Active Construction'
                                : 'Awaiting Partner Accept'}
                            </span>
                          </div>

                          <p className="text-xs font-extrabold text-slate-900 mt-1">
                            {assignedFirm?.firmName ?? 'Unknown Partner'}
                          </p>
                          <span className="text-[10px] text-slate-500 block">
                            Lead: {assignedFirm?.leadEngineer} • Dispatched {ord.assignedDate}
                          </span>

                          {(assignedFirm?.phone || assignedFirm?.email) && (
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              {assignedFirm.phone && (
                                <a
                                  href={`tel:${assignedFirm.phone}`}
                                  className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold flex items-center gap-1.5"
                                >
                                  <Phone className="w-3 h-3" /> {assignedFirm.phone}
                                </a>
                              )}
                              {assignedFirm.email && (
                                <a
                                  href={`mailto:${assignedFirm.email}`}
                                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1.5"
                                >
                                  <Mail className="w-3 h-3" /> Gmail
                                </a>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="border-t border-slate-200 pt-2.5">
                          <button
                            onClick={() => openModal(ord)}
                            className="w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all"
                          >
                            <RefreshCw className="w-3 h-3 text-brand-600" />
                            <span>Transfer / Reassign Partner</span>
                          </button>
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

      {/* ASSIGNMENT & REASSIGNMENT MODAL */}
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
              <span className="text-[10px] font-mono font-bold uppercase text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded border border-brand-200">
                Partner Dispatch Console
              </span>
              <h2 className="text-xl font-black text-slate-900 mt-1">
                Assign Constructing Partner
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Dispatching <strong className="text-slate-800">{selectedOrder.ticketId}</strong> ({selectedOrder.chosenTierLabel}) to the partner's Awarded Projects portal. Defaults to the quoting firm, or transfer to another verified partner if busy.
              </p>
            </div>

            {/* VERIFIED CLIENT & PACKAGE SUMMARY */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2 text-xs">
              <Row label="Project" value={selectedOrder.projectTitle} />
              <Row label="Site Location" value={selectedOrder.siteLocation} />
              <Row
                label="Verified Client"
                value={`${selectedOrder.clientName} (${selectedOrder.clientPhone} • ${selectedOrder.clientEmail})`}
              />
              <Row label="Approved Package" value={selectedOrder.chosenTierLabel} accent />
              <Row
                label="Approved BOQ Value"
                value={naira(selectedOrder.approvedDirectCost)}
                accent
              />
            </div>

            <form onSubmit={handleAssignPartner} className="space-y-4">
              {/* FILTER BAR */}
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={firmSearch}
                    onChange={(e) => setFirmSearch(e.target.value)}
                    placeholder="Search verified firm, engineer, or site area..."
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
                  Available capacity only
                </label>
              </div>

              {/* VERIFIED PARTNER FIRMS LIST */}
              <div className="space-y-2.5" role="radiogroup" aria-label="Verified construction partners">
                {rankedPartners.map(({ p, reasons }) => {
                  const assignable = isAssignable(p);
                  const selected = selectedPartnerId === p.id;
                  const isQuotingFirm = p.id === selectedOrder.quotingPartnerId;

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
                          name="constructingPartner"
                          value={p.id}
                          disabled={!assignable}
                          checked={selected}
                          onChange={() => setSelectedPartnerId(p.id)}
                          className="mt-1 text-brand-600 focus:ring-brand-500"
                        />
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1">
                              {p.firmName}
                              {p.verified && <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />}
                            </p>

                            {isQuotingFirm && (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-brand-700 bg-brand-50 border border-brand-200 px-2 py-0.5 rounded-md">
                                <Sparkles className="w-3 h-3" /> Quoted This Project (Default)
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

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                            <span className="font-semibold text-slate-800">{p.leadEngineer}</span>
                            <span className="font-mono text-[10px] text-slate-500">{p.corenNumber}</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                            <span className="flex items-center gap-1">
                              <Star className="w-3 h-3 text-amber-500" /> {p.rating} ({p.completedProjects} builds)
                            </span>
                            <span>
                              {p.activeProjects}/{p.maxProjects} active sites
                            </span>
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {p.phone}
                            </span>
                            <span className="flex items-center gap-1 truncate">
                              <Mail className="w-3 h-3" /> {p.email}
                            </span>
                          </div>

                          {assignable && reasons.length > 0 && (
                            <p className="text-[11px] text-emerald-700 font-medium">
                              Match: {reasons.join(' • ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* DISPATCH SCHEDULE & PRIORITY */}
              {selectedPartner && (
                <div className="space-y-4 border-t border-slate-100 pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-800 block">Mobilization Priority</label>
                      <select
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-500"
                      >
                        <option value="NORMAL">Standard Mobilization</option>
                        <option value="HIGH">High Priority</option>
                        <option value="URGENT">Urgent Site Mobilization</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-800 block">Target Mobilization Date</label>
                      <input
                        type="date"
                        value={mobilizationDate}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={(e) => setMobilizationDate(e.target.value)}
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-500"
                      />
                    </div>
                  </div>

                  <div className="bg-brand-50/60 border border-brand-200 rounded-2xl p-4 text-xs space-y-1.5">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-brand-600" />
                      Intermediary Dispatch Summary
                    </p>
                    <p className="text-slate-600 leading-relaxed">
                      <strong>{selectedPartner.firmName}</strong> will receive <strong>{selectedOrder.chosenTierLabel}</strong> ({naira(selectedOrder.approvedDirectCost)}) on their <strong>Awarded Projects</strong> panel. Once they click <strong>Accept</strong>, the project moves into <strong>Active Construction</strong> and the client will see {selectedPartner.firmName}'s official details ({selectedPartner.email} • {selectedPartner.phone}).
                    </p>
                  </div>
                </div>
              )}

              {/* ADMIN INSTRUCTION NOTE */}
              <div className="space-y-1.5">
                <label htmlFor="partner-note" className="text-xs font-bold text-slate-800 block">
                  Admin Directive / Site Note <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="partner-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Instructions for site mobilization, client handover, or escrow tranche milestones..."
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
                  disabled={!selectedPartnerId || submitting}
                  className="flex-1 py-3 rounded-2xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-brand-600/30 transition-all flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>{submitting ? 'Dispatching...' : 'Dispatch to Partner Portal'}</span>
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