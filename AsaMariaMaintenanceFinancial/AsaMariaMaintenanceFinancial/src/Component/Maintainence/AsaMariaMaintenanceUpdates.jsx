import React, { useState, useEffect } from "react";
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
import {
  getAdminPropertyCareOverviewApi,
  adminApproveMaterialFeeApi,
  adminCompleteSignOffApi,
} from "../../api/maintenance/maintenance.api";

export function AsaMariaMaintenanceUpdates() {
  const [selectedUpdate, setSelectedUpdate] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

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

  const handleApproveMaterialQuotation = async (id) => {
    try {
      setProcessingId(id);
      await adminApproveMaterialFeeApi(id);
      await loadUpdates();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to approve material fee.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleMarkCompletedAndAutoPay = async (id) => {
    try {
      setProcessingId(id);
      await adminCompleteSignOffApi(id);
      setSelectedUpdate(null);
      await loadUpdates();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to complete sign-off.");
    } finally {
      setProcessingId(null);
    }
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

      {loading ? (
        <div className="p-10 text-center text-xs font-mono text-slate-400">
          Loading live field updates...
        </div>
      ) : updates.length === 0 ? (
        <div className="p-12 text-center bg-slate-900/40 rounded-2xl border border-slate-800 text-xs font-mono text-slate-500">
          No active field updates yet. Dispatch a specialist from Assign Service Agent.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {updates.map((item) => {
            const cautionBal = item.activity?.cautionFee ?? 0;
            const agentName =
              item.assignedWorker?.companyName ||
              item.assignedWorker?.name ||
              "Assigned Specialist";

            return (
              <div
                key={item._id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl"
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-[11px] font-bold">
                        {item.jobId}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        Ticket: {item.ticketId}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white mt-1.5">
                      {agentName}
                    </h3>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      {item.propertyAddress}
                    </p>
                  </div>

                  <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(item.updatedAt).toLocaleDateString()}
                  </span>
                </div>

                {/* TENANT & CAUTION LEDGER */}
                <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xs">
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 uppercase block">
                      Tenant (Call to Verify)
                    </span>
                    <span className="font-bold text-white block">
                      {item.tenantName}
                    </span>
                    <a
                      href={`tel:${item.tenantPhone}`}
                      className="text-[11px] font-mono text-emerald-400 hover:underline inline-flex items-center gap-1 mt-0.5"
                    >
                      <PhoneCall className="w-3 h-3" /> {item.tenantPhone}
                    </a>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono text-slate-500 uppercase block">
                      Quotation vs. Caution Bal.
                    </span>
                    <span className="font-mono font-bold text-amber-400 block">
                      Quote: ₦
                      {(
                        (item.materialSubtotal || 0) +
                        (item.grossWorkmanship || 0)
                      ).toLocaleString()}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400">
                      Escrow Bal: ₦{cautionBal.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* STEP A: QUOTATION & MATERIAL FEE AUTHORIZATION */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 uppercase block">
                      1. Material Fee Disbursement (₦
                      {(item.materialSubtotal || 0).toLocaleString()})
                    </span>
                    <span className="text-slate-300">
                      {item.materialFeeStatus === "MATERIAL_FEE_PAID"
                        ? "Verified with tenant & Material Fee paid to agent."
                        : item.materialFeeStatus === "PENDING_FINANCE"
                        ? "Call tenant to verify quotation before paying material fee."
                        : "Awaiting specialist on-site quotation."}
                    </span>
                  </div>

                  {item.materialFeeStatus === "PENDING_FINANCE" && (
                    <button
                      disabled={processingId === item._id}
                      onClick={() => handleApproveMaterialQuotation(item._id)}
                      className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs whitespace-nowrap"
                    >
                      {processingId === item._id
                        ? "Authorizing..."
                        : "Approve & Pay Material Fee"}
                    </button>
                  )}

                  {item.materialFeeStatus === "MATERIAL_FEE_PAID" && (
                    <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold whitespace-nowrap">
                      ✓ Material Fee Paid
                    </span>
                  )}
                </div>

                {/* STEP B: COMPLETION PROOF & AUTOMATIC WORKMANSHIP RELEASE */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 uppercase block">
                      2. Work Completion & Auto-Workmanship (₦
                      {(item.netWorkmanship || 0).toLocaleString()})
                    </span>
                    <span className="text-slate-300">
                      {item.status === "COMPLETED_AND_PAID"
                        ? "Tenant confirmed satisfaction. Workmanship auto-credited."
                        : item.afterPhoto
                        ? "Agent uploaded Before/After photos. Call tenant to confirm."
                        : "Awaiting agent execution & completion photos."}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedUpdate(item)}
                      className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5 text-amber-400" /> Inspect Photos
                    </button>

                    {item.status === "AWAITING_ADMIN_SIGN_OFF" && (
                      <button
                        disabled={processingId === item._id}
                        onClick={() => handleMarkCompletedAndAutoPay(item._id)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs whitespace-nowrap"
                      >
                        {processingId === item._id
                          ? "Settling..."
                          : "Mark Complete & Auto-Pay"}
                      </button>
                    )}

                    {item.status === "COMPLETED_AND_PAID" && (
                      <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold whitespace-nowrap">
                        ✓ Completed & Auto-Paid
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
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
                onClick={() => handleMarkCompletedAndAutoPay(selectedUpdate._id)}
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
    </div>
  );
}