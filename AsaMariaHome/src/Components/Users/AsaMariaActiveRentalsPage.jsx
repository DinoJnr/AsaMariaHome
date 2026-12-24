import React, { useState, useEffect } from 'react';
import {
  Building,
  Building2,
  Home,
  CalendarDays,
  MapPin,
  Key,
  ShieldCheck,
  Clock,
  PhoneCall,
  ExternalLink,
  QrCode,
  Sparkles,
  X,
  Send,
  CalendarPlus,
  Wrench,
  Camera,
  Plus,
  Trash2,
  AlertCircle,
  ClipboardList,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getMyActivitiesApi } from '../../api/users/escrow.api';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';
import { applyRefundApi } from '../../api/users/walletApi';
import {
  getTenantMaintenanceOverviewApi,
  createTenantMaintenanceRequestApi,
} from '../../api/maintenance/maintenance.api';

export function AsaMariaActiveRentalsPage() {
  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'Residential' | 'Shortlet' | 'Commercial'
  const [selectedBookingForKey, setSelectedBookingForKey] = useState(null);
  const [refundRequestedIds, setRefundRequestedIds] = useState([]);
  const [extendStayModalBooking, setExtendStayModalBooking] = useState(null);
  const [extendNights, setExtendNights] = useState(1);

  // Live Data State
  const [bookings, setBookings] = useState([]);
  const [maintenanceTickets, setMaintenanceTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pinRequest, setPinRequest] = useState(null);

  // Maintenance History Modal State (prevents card expansion)
  const [historyBooking, setHistoryBooking] = useState(null);

  // Maintenance Request Modal State (Residential Rental Only)
  const [maintenanceBooking, setMaintenanceBooking] = useState(null);
  const [issueCategory, setIssueCategory] = useState('Plumbing & Pipe Leakage');
  const [urgency, setUrgency] = useState('HIGH');
  const [issueDescription, setIssueDescription] = useState('');
  const [faultPhotoFiles, setFaultPhotoFiles] = useState([]);
  const [faultPhotoPreviews, setFaultPhotoPreviews] = useState([]);

  const loadRentalsAndTickets = async () => {
    try {
      setLoading(true);
      const [actRes, maintRes] = await Promise.all([
        getMyActivitiesApi().catch(() => ({ activities: [] })),
        getTenantMaintenanceOverviewApi().catch(() => ({ activeLeases: [], tickets: [] })),
      ]);

      setMaintenanceTickets(maintRes.tickets || []);

      const rawActivities = actRes.activities || actRes.data || [];
      const activeLeasesMap = Object.fromEntries(
        (maintRes.activeLeases || []).map((l) => [String(l.activityId), l])
      );

      // Filter strictly to Rented / Leased / Shortlet properties (exclude outright Sale & Land purchases)
      const rentalOnlyActivities = rawActivities.filter((act) => {
        const listingType = (act.property?.listingType || act.listingType || '').toLowerCase();
        const kind = (act.kind || '').toLowerCase();
        const propCategory = (act.property?.category || act.category || '').toLowerCase();

        // Exclude outright purchases & land
        if (listingType === 'sale' || kind === 'purchase' || kind === 'buy' || propCategory === 'land') {
          return false;
        }

        return (
          listingType === 'rent' ||
          listingType === 'shortlet' ||
          kind === 'rental' ||
          kind === 'shortlet' ||
          kind === 'short-let' ||
          Boolean(activeLeasesMap[String(act._id)])
        );
      });

      const mapped = rentalOnlyActivities.map((act) => {
        const leaseInfo = activeLeasesMap[String(act._id)];
        const propCategory = (act.property?.category || act.category || '').toLowerCase();
        const listingType = (act.property?.listingType || act.listingType || '').toLowerCase();
        const kind = (act.kind || '').toLowerCase();

        const isShortlet =
          propCategory === 'shortlet' ||
          listingType === 'shortlet' ||
          kind === 'shortlet' ||
          kind === 'short-let';

        const isCommercial = propCategory === 'commercial';

        const categoryLabel = isShortlet
          ? 'Shortlet'
          : isCommercial
          ? 'Commercial'
          : 'Residential';

        const IconComp = isShortlet ? CalendarDays : isCommercial ? Building2 : Home;

        const isCheckedOut =
          act.status === 'Completed' || act.status === 'Checked Out' || act.stage === 'COMPLETED';

        return {
          id: act.activityId || act.reference || act._id,
          activityId: act._id,
          title:
            leaseInfo?.propertyTitle ||
            act.property?.title ||
            act.title ||
            'AsaMaria Verified Property',
          location:
            leaseInfo?.propertyAddress ||
            act.property?.location ||
            act.location ||
            'Lagos, Nigeria',
          category: categoryLabel,
          icon: IconComp,
          image:
            leaseInfo?.propertyImage ||
            act.property?.images?.[0] ||
            act.image ||
            'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80',
          hostName:
            leaseInfo?.hostName ||
            act.host?.name ||
            act.landlordName ||
            'AsaMaria Verified Host',
          hostPhone: leaseInfo?.hostPhone || act.host?.phone || '+234 800 000 0000',
          status: isCheckedOut ? 'Checked Out' : 'Active Tenancy',
          period: leaseInfo?.period || act.duration || act.period || 'Active Lease Term',
          totalPaid: act.totalAmount || act.amountPaid || 0,
          cautionFee: leaseInfo?.cautionBalance ?? act.cautionFee ?? 0,
          cautionDeductions: act.cautionDeductions || 0,
          checkInCode: leaseInfo?.checkInCode || act.accessCode || 'ASA-8821-KEY',
          wifiPass: leaseInfo?.wifiPass || act.wifiPass || 'AsaMariaResident2026',
          canApplyRefund: isCheckedOut && (act.cautionFee || 0) > 0,
        };
      });

      if (mapped.length === 0 && (maintRes.activeLeases || []).length > 0) {
        const fallbackLeases = maintRes.activeLeases.map((lease) => ({
          id: lease.activityRef || lease.activityId,
          activityId: lease.activityId,
          title: lease.propertyTitle,
          location: lease.propertyAddress,
          category: 'Residential',
          icon: Home,
          image:
            lease.propertyImage ||
            'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80',
          hostName: lease.hostName || 'AsaMaria Verified Landlord',
          hostPhone: lease.hostPhone || '+234 800 000 0000',
          status: 'Active Tenancy',
          period: lease.period || 'Active Annual Lease',
          totalPaid: lease.totalPaid || 0,
          cautionFee: lease.cautionBalance || 0,
          cautionDeductions: 0,
          checkInCode: lease.checkInCode || 'ASA-8821-KEY',
          wifiPass: lease.wifiPass || 'AsaMariaResident2026',
          canApplyRefund: false,
        }));
        setBookings(fallbackLeases);
      } else {
        setBookings(mapped);
      }
    } catch (err) {
      console.error('Failed to load rentals & maintenance:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRentalsAndTickets();
  }, []);

  const filteredBookings = bookings.filter(
    (b) => activeTab === 'ALL' || b.category === activeTab
  );

  const handleRequestRefund = (booking) => {
    if (refundRequestedIds.includes(booking.id)) return;
    setPinRequest({
      title: 'Confirm caution refund claim',
      description: 'Enter your PIN to claim your caution fee back.',
      onConfirm: async (pin) => {
        await applyRefundApi(booking.activityId || booking.id, pin);
        setRefundRequestedIds((prev) => [...prev, booking.id]);
      },
    });
  };

  const handleAddFaultPhoto = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setFaultPhotoFiles((prev) => [...prev, ...files]);
    setFaultPhotoPreviews((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
  };

  const handleRemoveFaultPhoto = (idx) => {
    setFaultPhotoFiles((prev) => prev.filter((_, i) => i !== idx));
    setFaultPhotoPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmitMaintenance = (e) => {
    e.preventDefault();
    if (!maintenanceBooking || !issueDescription.trim()) return;

    setPinRequest({
      title: 'Confirm maintenance request',
      description: 'Enter your PIN to send our workforce. Repair costs are deducted from your caution fee.',
      onConfirm: async (pin) => {
        setSubmitting(true);
        try {
          await createTenantMaintenanceRequestApi({
            activityId: maintenanceBooking.activityId,
            issueCategory,
            urgency,
            description: issueDescription.trim(),
            photoFiles: faultPhotoFiles,
            pin,
          });
          setMaintenanceBooking(null);
          setIssueDescription('');
          setFaultPhotoFiles([]);
          setFaultPhotoPreviews([]);
          await loadRentalsAndTickets();
        } finally {
          setSubmitting(false);
        }
      },
    });
  };

  const getTicketBadge = (status) => {
    if (status === 'SUBMITTED') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (status === 'COMPLETED_AND_PAID') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'QUOTED_PENDING_MATERIAL_PAY') return 'bg-purple-50 text-purple-700 border-purple-200';
    if (status === 'MATERIAL_FUNDED_PURCHASING' || status === 'EXECUTING_WORK')
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    return 'bg-sky-50 text-sky-700 border-sky-200';
  };

  // Tickets for the currently open Maintenance History modal
  const activeHistoryTickets = historyBooking
    ? maintenanceTickets.filter(
        (t) => String(t.activity?._id || t.activity) === String(historyBooking.activityId)
      )
    : [];

  return (
    <div className="space-y-8 pb-16 max-w-7xl mx-auto">
      {/* 1. HEADER HERO */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-8 rounded-3xl text-white shadow-2xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 -top-10 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-brand-300 text-xs font-medium border border-white/10 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-brand-400" />
            <span>Active Rentals, Shortlets & Commercial Stays</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Active Rentals & Stays</h1>
          <p className="text-slate-400 text-sm max-w-xl">
            Manage your rented residential apartments, shortlets, and commercial spaces—access digital keys, request residential maintenance, and claim caution escrow refunds.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <Link
            to="/wallet"
            className="flex items-center gap-2 px-5 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-2xl border border-white/15 backdrop-blur-md transition-all text-sm"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Escrow Wallet
          </Link>
          <Link
            to="/alllisting"
            className="flex items-center gap-2 px-5 py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-2xl shadow-lg shadow-brand-600/30 transition-all text-sm"
          >
            Book New Stay
          </Link>
        </div>
      </div>

      {/* 2. CATEGORY TABS (Aligned to Property.model.js: Residential, Shortlet, Commercial) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
          {['ALL', 'Residential', 'Shortlet', 'Commercial'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === tab
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab === 'ALL' ? 'All Rented & Stays' : tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs font-mono text-slate-500">
          <span className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200/60 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            {bookings.length} Active Rentals
          </span>
        </div>
      </div>

      {/* 3. BOOKINGS LIST */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 text-xs font-mono text-slate-500">
          Syncing your rented properties and caution escrow accounts...
        </div>
      ) : (
        <div className="space-y-6">
          {filteredBookings.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-sm space-y-4">
              <Building className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="text-lg font-bold text-slate-800">No active rentals found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Only rented residential apartments, shortlets, and commercial spaces appear here. Outright property purchases are listed in your portfolio.
              </p>
              <Link
                to="/alllisting"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 text-white text-xs font-bold rounded-xl shadow-md hover:bg-brand-700 transition-colors"
              >
                Explore Rentals & Shortlets
              </Link>
            </div>
          ) : (
            filteredBookings.map((booking) => {
              const Icon = booking.icon;
              const isRefundRequested = refundRequestedIds.includes(booking.id);
              const isResidentialRental = booking.category === 'Residential';
              const bookingTickets = maintenanceTickets.filter(
                (t) =>
                  String(t.activity?._id || t.activity) === String(booking.activityId)
              );

              return (
                <div
                  key={booking.id}
                  className="bg-white border border-slate-200/80 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all group"
                >
                  <div className="flex flex-col lg:flex-row">
                    {/* Property Image */}
                    <div className="lg:w-80 h-56 lg:h-auto relative overflow-hidden shrink-0">
                      <img
                        src={booking.image}
                        alt={booking.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent lg:hidden" />

                      <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-white text-xs font-bold flex items-center gap-1.5 border border-white/20">
                        <Icon className="w-3.5 h-3.5 text-brand-400" />
                        {booking.category}
                      </span>

                      <span className="absolute bottom-4 left-4 lg:hidden text-white font-mono text-xs font-bold">
                        {booking.id}
                      </span>
                    </div>

                    {/* Booking Details (Fixed compact height — tickets open in modal) */}
                    <div className="flex-1 p-6 flex flex-col justify-between space-y-6">
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
                          <div>
                            <span className="hidden lg:inline-block text-xs font-mono font-bold text-slate-400 mb-1">
                              {booking.id}
                            </span>
                            <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
                              {booking.title}
                            </h3>
                          </div>

                          <div className="flex items-center gap-2">
                            {booking.status === 'Active Tenancy' && (
                              <span className="px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold rounded-full flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                Active Tenancy
                              </span>
                            )}
                            {booking.status === 'Checked Out' && (
                              <span className="px-3 py-1 bg-slate-100 border border-slate-200 text-slate-600 text-xs font-extrabold rounded-full">
                                Checked Out
                              </span>
                            )}
                          </div>
                        </div>

                        <p className="text-xs text-slate-500 flex items-center gap-1.5 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                          {booking.location}
                        </p>

                        {/* Key Stay Metrics */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-5 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                          <div>
                            <p className="text-[10px] uppercase font-mono tracking-wider text-slate-400">
                              Duration / Period
                            </p>
                            <p className="text-xs font-bold text-slate-800 mt-0.5">{booking.period}</p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase font-mono tracking-wider text-slate-400">
                              Host Contact
                            </p>
                            <p className="text-xs font-bold text-slate-800 mt-0.5">{booking.hostName}</p>
                          </div>
                          <div className="col-span-2 sm:col-span-1">
                            <p className="text-[10px] uppercase font-mono tracking-wider text-slate-400">
                              Available Caution Escrow
                            </p>
                            <p className="text-xs font-mono font-black text-amber-600 mt-0.5">
                              ₦{Math.max(0, booking.cautionFee - booking.cautionDeductions).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Action Ribbon */}
                      <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`tel:${booking.hostPhone}`}
                            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                          >
                            <PhoneCall className="w-3.5 h-3.5 text-slate-500" />
                            Call Host
                          </a>
                          <button
                            onClick={() => setSelectedBookingForKey(booking)}
                            className="px-3 py-2 bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200/80 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                          >
                            <Key className="w-3.5 h-3.5 text-brand-600" />
                            Digital Key Pass
                          </button>

                          {/* Compact pill to open Maintenance Requests modal */}
                          {isResidentialRental && bookingTickets.length > 0 && (
                            <button
                              onClick={() => setHistoryBooking(booking)}
                              className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                            >
                              <ClipboardList className="w-3.5 h-3.5 text-amber-400" />
                              Maintenance ({bookingTickets.length})
                            </button>
                          )}
                        </div>

                        {/* Right Dynamic Action */}
                        <div className="flex flex-wrap items-center gap-2">
                          {isResidentialRental && booking.status === 'Active Tenancy' && (
                            <button
                              onClick={() => setMaintenanceBooking(booking)}
                              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all"
                            >
                              <Wrench className="w-3.5 h-3.5" />
                              Request Maintenance
                            </button>
                          )}

                          {booking.canApplyRefund ? (
                            <button
                              onClick={() => handleRequestRefund(booking)}
                              disabled={isRefundRequested}
                              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-sm ${
                                isRefundRequested
                                  ? 'bg-amber-100 text-amber-800 border border-amber-200 cursor-not-allowed'
                                  : 'bg-slate-900 hover:bg-slate-800 text-white'
                              }`}
                            >
                              {isRefundRequested ? (
                                <>
                                  <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                                  Refund Pending Review
                                </>
                              ) : (
                                <>
                                  <Send className="w-3.5 h-3.5" />
                                  Claim Caution Refund
                                </>
                              )}
                            </button>
                          ) : (
                            booking.category === 'Shortlet' && (
                              <button
                                onClick={() => setExtendStayModalBooking(booking)}
                                className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-colors"
                              >
                                <CalendarPlus className="w-3.5 h-3.5 text-emerald-600" />
                                Extend Stay
                              </button>
                            )
                          )}

                          <Link
                            to="/wallet"
                            className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors"
                            title="View Escrow Ledger"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* MAINTENANCE HISTORY MODAL (Keeps rental cards compact) */}
      {historyBooking && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Maintenance Requests ({activeHistoryTickets.length})
                  </h3>
                  <p className="text-xs text-slate-500">{historyBooking.title}</p>
                </div>
              </div>

              <button
                onClick={() => setHistoryBooking(null)}
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Ticket List */}
            <div className="p-6 overflow-y-auto space-y-3 flex-1">
              {activeHistoryTickets.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">
                  No maintenance requests submitted for this apartment yet.
                </p>
              ) : (
                activeHistoryTickets.map((t) => (
                  <div
                    key={t._id}
                    className="p-4 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-start gap-3">
                      {t.tenantFaultPhotos?.[0] && (
                        <img
                          src={t.tenantFaultPhotos[0]}
                          alt="Fault"
                          className="w-12 h-12 rounded-xl object-cover border border-slate-700 shrink-0"
                        />
                      )}
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-amber-400">
                            {t.ticketId}
                          </span>
                          <span className="font-bold text-white">{t.issueCategory}</span>
                        </div>
                        <p className="text-[11px] text-slate-300">{t.description}</p>
                        <span className="text-[10px] font-mono text-slate-400 block">
                          Agent:{' '}
                          {t.assignedWorker?.companyName ||
                            t.assignedWorker?.name ||
                            'Pending Admin Dispatch'}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold self-start sm:self-center whitespace-nowrap ${getTicketBadge(
                        t.status
                      )}`}
                    >
                      {t.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            {historyBooking.status === 'Active Tenancy' && (
              <div className="p-4 border-t border-slate-100 bg-slate-50 shrink-0 flex justify-end">
                <button
                  onClick={() => {
                    const target = historyBooking;
                    setHistoryBooking(null);
                    setMaintenanceBooking(target);
                  }}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  New Maintenance Request
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* REQUEST MAINTENANCE MODAL (RESIDENTIAL RENTAL ONLY) */}
      {maintenanceBooking && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl border border-slate-100 relative space-y-5">
            <button
              onClick={() => setMaintenanceBooking(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold uppercase text-amber-600">
                  Caution-Backed Apartment Care
                </span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Request Property Maintenance
                </h3>
                <p className="text-xs text-slate-500">{maintenanceBooking.title}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900 text-white flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] font-mono text-slate-400 uppercase block">
                  Available Caution Escrow Pool
                </span>
                <span className="text-[11px] text-slate-300">
                  Approved material & repair costs are settled from your escrow
                </span>
              </div>
              <span className="font-mono font-black text-emerald-400 text-base">
                ₦{(maintenanceBooking.cautionFee || 0).toLocaleString()}
              </span>
            </div>

            <form onSubmit={handleSubmitMaintenance} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Maintenance Trade Category
                  </label>
                  <select
                    value={issueCategory}
                    onChange={(e) => setIssueCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold text-slate-800 focus:outline-none focus:border-amber-500"
                  >
                    <option value="Plumbing & Pipe Leakage">Plumbing & Pipe Leakage</option>
                    <option value="Electrical Circuit & Lighting">
                      Electrical Circuit & Lighting
                    </option>
                    <option value="AC & Appliance Repair">AC & Appliance Repair</option>
                    <option value="Carpentry, Doors & Locks">Carpentry, Doors & Locks</option>
                    <option value="Compound Sanitation & Waste">
                      Compound Sanitation & Waste
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Urgency Level</label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold text-slate-800 focus:outline-none focus:border-amber-500"
                  >
                    <option value="NORMAL">Standard (24–48 hrs)</option>
                    <option value="HIGH">High Priority (Same Day)</option>
                    <option value="URGENT">Urgent Emergency</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Describe the Fault & Exact Room Location
                </label>
                <textarea
                  rows={3}
                  required
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="e.g., Kitchen sink pipe is leaking continuously underneath the cabinet..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              {/* PHOTO UPLOAD TO CLOUDINARY */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-amber-600" />
                    Upload Photos of the Issue (Shared with Admin & Assigned Agent)
                  </label>
                  <span className="text-[10px] font-mono text-slate-400">
                    {faultPhotoFiles.length} attached
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {faultPhotoPreviews.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative h-20 rounded-xl overflow-hidden border border-slate-200"
                    >
                      <img src={src} alt="Fault" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemoveFaultPhoto(idx)}
                        className="absolute top-1 right-1 p-1 rounded-full bg-slate-900/80 text-white hover:bg-rose-600"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  <label className="h-20 rounded-xl border-2 border-dashed border-slate-300 hover:border-amber-500 bg-slate-50 flex flex-col items-center justify-center gap-1 cursor-pointer text-slate-500 hover:text-amber-600 transition-colors">
                    <Plus className="w-5 h-5" />
                    <span className="text-[10px] font-bold">Add Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleAddFaultPhoto}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 flex items-start gap-2 text-[11px] text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Once submitted, Admin will verify your fault photos, dispatch a certified specialist, and call you to confirm the repair quotation before deducting from your caution escrow.
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-extrabold rounded-2xl shadow-lg transition-all text-xs flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4 text-amber-400" />
                {submitting ? 'Uploading Photos & Submitting...' : 'Submit Maintenance Request to Admin'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DIGITAL KEY / PASS MODAL */}
      {selectedBookingForKey && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 relative text-center space-y-5">
            <button
              onClick={() => setSelectedBookingForKey(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 bg-brand-50 text-brand-600 rounded-2xl flex items-center justify-center mx-auto border border-brand-100">
              <Key className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-900">Smart Access Pass</h3>
              <p className="text-xs text-slate-500 mt-1">{selectedBookingForKey.title}</p>
            </div>

            <div className="bg-slate-900 text-white p-6 rounded-2xl space-y-3 relative overflow-hidden">
              <div className="bg-white p-3 rounded-xl inline-block mx-auto shadow-inner">
                <QrCode className="w-28 h-28 text-slate-900" />
              </div>
              <div>
                <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                  Door Lock PIN / Access Code
                </p>
                <p className="text-2xl font-black font-mono tracking-widest text-emerald-400 mt-1">
                  {selectedBookingForKey.checkInCode}
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 text-left space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Wi-Fi Network:</span>
                <span className="font-bold text-slate-800">AsaMaria_Guest</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Wi-Fi Password:</span>
                <span className="font-mono font-bold text-brand-700">
                  {selectedBookingForKey.wifiPass}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EXTEND STAY MODAL */}
      {extendStayModalBooking && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative space-y-5">
            <button
              onClick={() => setExtendStayModalBooking(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CalendarPlus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Extend Your Stay</h3>
                <p className="text-xs text-slate-500">{extendStayModalBooking.title}</p>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-700 uppercase font-mono">
                Select Additional Nights
              </label>
              <div className="flex items-center gap-3">
                {[1, 2, 3, 5, 7].map((num) => (
                  <button
                    key={num}
                    onClick={() => setExtendNights(num)}
                    className={`flex-1 py-3 rounded-2xl font-mono text-sm font-bold border transition-all ${
                      extendNights === num
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    +{num} {num === 1 ? 'Night' : 'Nights'}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => setExtendStayModalBooking(null)}
              className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-2xl shadow-lg shadow-emerald-500/20 transition-all text-sm"
            >
              Pay & Confirm Extension (₦{(70000 * extendNights).toLocaleString()})
            </button>
          </div>
        </div>
      )}
      <TransactionPinModal open={!!pinRequest} onClose={() => setPinRequest(null)} {...pinRequest} />
    </div>
  );
}