import React, { useState, useEffect, useMemo } from "react";
import {
  ClipboardCheck,
  PhoneCall,
  ShieldCheck,
  MapPin,
  Clock,
  Eye,
  X,
  RefreshCw,
} from "lucide-react";
import TransactionPinModal from "../TransactiionModal/TransactionPinModal"; // adjust path if needed
import {
  getAdminPropertyCareOverviewApi,
  adminApproveMaterialFeeApi,
  adminCompleteSignOffApi,
} from "../../api/maintenance/maintenance.api";

const STATUS_BADGE = {
  ON_SITE_INSPECTION: {
    label: "On-Site Inspection",
    style: "bg-sky-500/10 text-sky-400 border-sky-500/30",
  },
  QUOTED_PENDING_MATERIAL_PAY: {
    label: "Pending Material Pay",
    style: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  },
  MATERIAL_FUNDED_PURCHASING: {
    label: "Purchasing Materials",
    style: "bg-indigo-500/10 text-indigo-400 border-indigo-500/30",
  },
  EXECUTING_WORK: {
    label: "Executing Work",
    style: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  },
  AWAITING_ADMIN_SIGN_OFF: {
    label: "Awaiting Sign-Off",
    style: "bg-amber-500/10 text-amber-300 border-amber-500/40",
  },
  COMPLETED_AND_PAID: {
    label: "Completed & Paid",
    style: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  },
};

export function AsaMariaMaintenanceUpdates() {
  const [selectedUpdate, setSelectedUpdate] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [activeFilter, setActiveFilter] = useState("ALL"); // ALL | PENDING | IN_PROGRESS | COMPLETED
  const [pinAction, setPinAction] = useState(null);

  const loadUpdates = async () => {
    try {
      setLoading(true);
      const res = await getAdminPropertyCareOverviewApi();
      const activeOrCompleted = (res.tickets || []).filter((t) =>
        [
          "ON_SITE_INSPECTION",
          "QUOTED_PENDING_MATERIAL_PAY",
          "MATERIAL_FUNDED_PURCHASING",
          "EXECUTING_WORK",
          "AWAITING_ADMIN_SIGN_OFF",
          "COMPLETED_AND_PAID",
        ].includes(t.status)
      );
      setUpdates(activeOrCompleted);
    } catch (err) {
      console.error("Failed to fetch field updates:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUpdates();
  }, []);

  const handleApproveMaterialQuotation = (item) => {
    const agentName =
      item.assignedWorker?.companyName ||
      item.assignedWorker?.name ||
      "Assigned Specialist";

    setPinAction({
      title: "Approve Material Fee",
      confirmLabel: "Authorize Payment",
      details: [
        { label: "Job ID", value: item.jobId },
        { label: "Specialist", value: agentName },
        { label: "Tenant", value: item.tenantName },
        {
          label: "Material Fee",
          value: `₦${(item.materialSubtotal || 0).toLocaleString()}`,
        },
      ],
      run: async (pin) => {
        try {
          setProcessingId(item._id);
          await adminApproveMaterialFeeApi(item._id, pin);
          await loadUpdates();
        } catch (err) {
          alert(err.response?.data?.message || "Failed to approve material fee.");
          throw err;
        } finally {
          setProcessingId(null);
        }
      },
    });
  };

  const handleMarkCompletedAndAutoPay = (item) => {
    const agentName =
      item.assignedWorker?.companyName ||
      item.assignedWorker?.name ||
      "Assigned Specialist";

    setPinAction({
      title: "Complete & Auto-Pay Workmanship",
      confirmLabel: "Sign Off & Pay",
      details: [
        { label: "Job ID", value: item.jobId },
        { label: "Specialist", value: agentName },
        { label: "Tenant", value: item.tenantName },
        {
          label: "Net Workmanship",
          value: `₦${(item.netWorkmanship || 0).toLocaleString()}`,
        },
      ],
      run: async (pin) => {
        try {
          setProcessingId(item._id);
          await adminCompleteSignOffApi(item._id, pin);
          setSelectedUpdate(null);
          await loadUpdates();
        } catch (err) {
          alert(err.response?.data?.message || "Failed to complete sign-off.");
          throw err;
        } finally {
          setProcessingId(null);
        }
      },
    });
  };

  // Group updates into Pending Action, In Progress, and Completed
  const grouped = useMemo(() => {
    const pending = [];
    const inProgress = [];
    const completed = [];

    for (const item of updates) {
      if (item.status === "COMPLETED_AND_PAID") {
        completed.push(item);
      } else if (
        item.materialFeeStatus === "PENDING_FINANCE" ||
        item.status === "QUOTED_PENDING_MATERIAL_PAY" ||
        item.status === "AWAITING_ADMIN_SIGN_OFF"
      ) {
        pending.push(item);
      } else {
        inProgress.push(item);
      }
    }

    return { pending, inProgress, completed };
  }, [updates]);

  const renderSection = (title, items, accentClass, emptyText) => {
    if (items.length === 0) {
      return (
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
          <h2 className={`text-xs font-mono font-bold uppercase tracking-wider ${accentClass}`}>
            {title} (0)
          </h2>
          <p className="text-xs text-slate-500 font-mono mt-2">{emptyText}</p>
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className={`text-xs font-mono font-bold uppercase tracking-wider ${accentClass}`}>
            {title} ({items.length})
          </h2>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl divide-y divide-slate-800 overflow-hidden shadow-xl">
          {items.map((item) => {
            const cautionBal = item.activity?.cautionFee ?? 0;
            const agentName =
              item.assignedWorker?.companyName ||
              item.assignedWorker?.name ||
              "Assigned Specialist";
            const badge = STATUS_BADGE[item.status] || {
              label: item.status,
              style: "bg-slate-800 text-slate-300 border-slate-700",
            };
            const quoteTotal =
              (item.materialSubtotal || 0) + (item.grossWorkmanship || 0);

            return (
              <div
                key={item._id}
                className="p-4 sm:p-5 hover:bg-slate-800/40 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* LEFT: Job & Location Info */}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-[11px] font-bold">
                      {item.jobId}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      Ticket: {item.ticketId}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full border font-mono text-[10px] font-bold ${badge.style}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <h3 className="text-sm font-bold text-white">{agentName}</h3>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      {item.propertyAddress}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pt-0.5">
                    <span className="text-slate-300 font-medium">
                      Tenant: <strong className="text-white">{item.tenantName}</strong>
                    </span>
                    <a
                      href={`tel:${item.tenantPhone}`}
                      className="font-mono text-emerald-400 hover:underline inline-flex items-center gap-1"
                    >
                      <PhoneCall className="w-3 h-3" /> {item.tenantPhone}
                    </a>
                    <span className="text-[11px] font-mono text-slate-500 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(item.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* MIDDLE: Financial Summary */}
                <div className="flex items-center gap-5 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5 text-xs shrink-0">
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 uppercase block">
                      Quote / Materials
                    </span>
                    <span className="font-mono font-bold text-amber-400">
                      ₦{quoteTotal.toLocaleString()}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 block">
                      Mat: ₦{(item.materialSubtotal || 0).toLocaleString()}
                    </span>
                  </div>

                  <div className="w-px h-8 bg-slate-800" />

                  <div>
                    <span className="text-[10px] font-mono text-slate-500 uppercase block">
                      Escrow / Net Labor
                    </span>
                    <span className="font-mono font-bold text-emerald-400">
                      ₦{cautionBal.toLocaleString()}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 block">
                      Pay: ₦{(item.netWorkmanship || 0).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* RIGHT: Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => setSelectedUpdate(item)}
                    className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5 text-amber-400" /> Photos
                  </button>

                  {item.materialFeeStatus === "PENDING_FINANCE" && (
                    <button
                      disabled={processingId === item._id}
                      onClick={() => handleApproveMaterialQuotation(item)}
                      className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs whitespace-nowrap"
                    >
                      {processingId === item._id
                        ? "Authorizing..."
                        : "Approve Material Fee"}
                    </button>
                  )}

                  {item.status === "AWAITING_ADMIN_SIGN_OFF" && (
                    <button
                      disabled={processingId === item._id}
                      onClick={() => handleMarkCompletedAndAutoPay(item)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs whitespace-nowrap"
                    >
                      {processingId === item._id
                        ? "Settling..."
                        : "Complete & Auto-Pay"}
                    </button>
                  )}

                  {item.materialFeeStatus === "MATERIAL_FEE_PAID" &&
                    item.status !== "COMPLETED_AND_PAID" && (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold whitespace-nowrap">
                        ✓ Mat. Paid
                      </span>
                    )}

                  {item.status === "COMPLETED_AND_PAID" && (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold whitespace-nowrap">
                      ✓ Settled
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 text-slate-100 font-sans pb-16">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <ClipboardCheck className="w-4 h-4" />
            <span>AsaMaria Residential Care • Field Verification & Sign-Off</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Maintenance Field Updates & Completion Sign-Off
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Inspect agent site photos, call tenants to verify quotations & job
            completion, and automatically release workmanship payouts.
          </p>
        </div>

        <button
          onClick={loadUpdates}
          className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300 hover:text-amber-400 flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Feed
        </button>
      </div>

      {/* FILTER TABS */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "ALL", label: "All Updates", count: updates.length },
          { key: "PENDING", label: "Pending Action", count: grouped.pending.length },
          { key: "IN_PROGRESS", label: "In Progress", count: grouped.inProgress.length },
          { key: "COMPLETED", label: "Completed", count: grouped.completed.length },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveFilter(tab.key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold border transition ${
              activeFilter === tab.key
                ? "bg-amber-500 text-slate-950 border-amber-500"
                : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700"
            }`}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-10 text-center text-xs font-mono text-slate-400">
          Loading live field updates...
        </div>
      ) : updates.length === 0 ? (
        <div className="p-12 text-center bg-slate-900/40 rounded-2xl border border-slate-800 text-xs font-mono text-slate-500">
          No active field updates yet. Dispatch a specialist from Assign Service Agent.
        </div>
      ) : (
        <div className="space-y-6">
          {(activeFilter === "ALL" || activeFilter === "PENDING") &&
            renderSection(
              "Pending Admin Action (Approve Material Fee / Sign-Off)",
              grouped.pending,
              "text-amber-400",
              "No jobs waiting for your approval right now."
            )}

          {(activeFilter === "ALL" || activeFilter === "IN_PROGRESS") &&
            renderSection(
              "In Progress (Inspection / Purchasing / Executing)",
              grouped.inProgress,
              "text-sky-400",
              "No jobs currently in progress."
            )}

          {(activeFilter === "ALL" || activeFilter === "COMPLETED") &&
            renderSection(
              "Completed & Paid",
              grouped.completed,
              "text-emerald-400",
              "No completed jobs yet."
            )}
        </div>
      )}

      {/* PHOTO & RECEIPT AUDIT MODAL */}
      {selectedUpdate && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-5 relative shadow-2xl">
            <button
              onClick={() => setSelectedUpdate(null)}
              className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] font-mono font-bold uppercase text-amber-400">
                Full Photo & Receipt Audit • {selectedUpdate.jobId}
              </span>
              <h2 className="text-lg font-bold text-white mt-1">
                {selectedUpdate.assignedWorker?.companyName ||
                  selectedUpdate.assignedWorker?.name}{" "}
                — {selectedUpdate.tenantName}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2">
                <span className="font-bold text-slate-300 block">
                  Tenant Complaint Photos
                </span>
                <div className="flex flex-wrap gap-2">
                  {(selectedUpdate.tenantFaultPhotos || []).length > 0 ? (
                    selectedUpdate.tenantFaultPhotos.map((src, i) => (
                      <img
                        key={i}
                        src={src}
                        alt="Tenant"
                        className="w-24 h-24 rounded-xl object-cover border border-slate-700"
                      />
                    ))
                  ) : (
                    <span className="text-slate-500 italic">None attached</span>
                  )}
                </div>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2">
                <span className="font-bold text-slate-300 block">
                  Store Purchase Receipts
                </span>
                <div className="flex flex-wrap gap-2">
                  {(selectedUpdate.receiptPhotos || []).length > 0 ? (
                    selectedUpdate.receiptPhotos.map((src, i) => (
                      <img
                        key={i}
                        src={src}
                        alt="Receipt"
                        className="w-24 h-24 rounded-xl object-cover border border-slate-700"
                      />
                    ))
                  ) : (
                    <span className="text-slate-500 italic">
                      No receipts uploaded yet
                    </span>
                  )}
                </div>
              </div>

              {selectedUpdate.beforePhoto && (
                <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2">
                  <span className="font-bold text-slate-300 block">
                    BEFORE Work Photo
                  </span>
                  <img
                    src={selectedUpdate.beforePhoto}
                    alt="Before"
                    className="w-full h-36 rounded-xl object-cover border border-slate-700"
                  />
                </div>
              )}

              {selectedUpdate.afterPhoto && (
                <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2">
                  <span className="font-bold text-emerald-400 block">
                    AFTER Work Photo (Completed)
                  </span>
                  <img
                    src={selectedUpdate.afterPhoto}
                    alt="After"
                    className="w-full h-36 rounded-xl object-cover border border-emerald-500/30"
                  />
                </div>
              )}
            </div>

            {selectedUpdate.status === "AWAITING_ADMIN_SIGN_OFF" && (
              <button
                disabled={processingId === selectedUpdate._id}
                onClick={() => handleMarkCompletedAndAutoPay(selectedUpdate)}
                className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-2xl flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                Confirm Customer Satisfaction & Auto-Release Workmanship (₦
                {(selectedUpdate.netWorkmanship || 0).toLocaleString()})
              </button>
            )}
          </div>
        </div>
      )}

      <TransactionPinModal
        open={Boolean(pinAction)}
        onClose={() => setPinAction(null)}
        onConfirm={(pin) => pinAction?.run(pin)}
        title={pinAction?.title || "Confirm with your PIN"}
        description="Enter your 4-digit staff Transaction PIN to continue."
        confirmLabel={pinAction?.confirmLabel || "Confirm"}
        details={pinAction?.details || []}
      />
    </div>
  );
}