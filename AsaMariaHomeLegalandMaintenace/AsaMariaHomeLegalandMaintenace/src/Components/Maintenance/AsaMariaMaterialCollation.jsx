import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Upload,
  Send,
  CheckCircle2,
  Clock,
  ArrowLeft,
  DollarSign,
  Image as ImageIcon,
  Receipt,
  Camera,
  ShieldCheck,
  PackageCheck,
  Percent,
  Phone,
  Mail,
  MapPin,
  Lock,
  Unlock,
  Briefcase,
  RefreshCw,
} from 'lucide-react';
import {
  getWorkerPortalOverviewApi,
  workerSubmitQuotationApi,
  workerUploadPurchaseReceiptsApi,
  workerSubmitCompletionProofApi,
} from '../../api/maintenance/maintenance.api';

function resolveStageFromStatus(status) {
  switch (status) {
    case 'ON_SITE_INSPECTION':
      return 1;
    case 'QUOTED_PENDING_MATERIAL_PAY':
      return 2;
    case 'MATERIAL_FUNDED_PURCHASING':
      return 3;
    case 'EXECUTING_WORK':
      return 4;
    case 'AWAITING_ADMIN_SIGN_OFF':
    case 'COMPLETED_AND_PAID':
      return 5;
    default:
      return 1;
  }
}

export function AsaMariaMaterialCollation() {
  const location = useLocation();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(location.state?.job?._id || '');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Local draft inputs keyed by ticket _id
  const [drafts, setDrafts] = useState({});

  const fetchActiveJobs = async () => {
    try {
      setLoading(true);
      const res = await getWorkerPortalOverviewApi();
      const activeList = (res.jobs || []).filter(
        (j) => j.status !== 'DISPATCHED_PENDING_WORKER'
      );
      setJobs(activeList);

      if (activeList.length > 0) {
        const targetId =
          selectedJobId && activeList.some((j) => j._id === selectedJobId)
            ? selectedJobId
            : activeList[0]._id;
        setSelectedJobId(targetId);

        setDrafts((prev) => {
          const next = { ...prev };
          activeList.forEach((j) => {
            if (!next[j._id]) {
              next[j._id] = {
                materialItems:
                  j.materialItems?.length > 0
                    ? j.materialItems.map((m, idx) => ({ ...m, id: idx + 1 }))
                    : [{ id: 1, name: '', qty: 1, price: 0 }],
                serviceCharge: j.grossWorkmanship || 25000,
                inspectionNotes: j.inspectionNotes || '',
                receiptFiles: [],
                receiptPreviews: [],
                itemFiles: [],
                itemPreviews: [],
                beforeFile: null,
                beforePreview: j.beforePhoto || null,
                afterFile: null,
                afterPreview: j.afterPhoto || null,
                executionNotes: j.executionNotes || '',
              };
            }
          });
          return next;
        });
      }
    } catch (err) {
      console.error('Failed to load active jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveJobs();
  }, []);

  const activeJob = jobs.find((j) => j._id === selectedJobId) || jobs[0];
  const draft = activeJob ? drafts[activeJob._id] || {} : {};
  const stage = activeJob ? resolveStageFromStatus(activeJob.status) : 1;

  const updateDraft = (patch) => {
    if (!activeJob) return;
    setDrafts((prev) => ({
      ...prev,
      [activeJob._id]: {
        ...prev[activeJob._id],
        ...patch,
      },
    }));
  };

  const handleAddItem = () => {
    updateDraft({
      materialItems: [
        ...(draft.materialItems || []),
        { id: Date.now(), name: '', qty: 1, price: 0 },
      ],
    });
  };

  const handleUpdateItem = (id, field, value) => {
    updateDraft({
      materialItems: (draft.materialItems || []).map((item) =>
        item.id === id
          ? { ...item, [field]: field === 'name' ? value : Number(value) }
          : item
      ),
    });
  };

  const handleRemoveItem = (id) => {
    updateDraft({
      materialItems: (draft.materialItems || []).filter((item) => item.id !== id),
    });
  };

  const handleMultiFileChange = (filesKey, previewsKey) => (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    const urls = selected.map((f) => URL.createObjectURL(f));
    updateDraft({
      [filesKey]: [...(draft[filesKey] || []), ...selected],
      [previewsKey]: [...(draft[previewsKey] || []), ...urls],
    });
  };

  const handleSingleFileChange = (fileKey, previewKey) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    updateDraft({
      [fileKey]: file,
      [previewKey]: URL.createObjectURL(file),
    });
  };

  // Stage 1 Submit: Quotation -> Locks at Stage 2 until Finance pays Material Fee
  const handleSendQuotation = async () => {
    try {
      setSubmitting(true);
      await workerSubmitQuotationApi(activeJob._id, {
        materialItems: draft.materialItems || [],
        serviceCharge: Number(draft.serviceCharge) || 0,
        inspectionNotes: draft.inspectionNotes || '',
      });
      await fetchActiveJobs();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not submit quotation.');
    } finally {
      setSubmitting(false);
    }
  };

  // Stage 3 Submit: Upload Receipts & Purchased Items to Cloudinary
  const handleUploadReceipts = async () => {
    try {
      setSubmitting(true);
      await workerUploadPurchaseReceiptsApi(activeJob._id, {
        receiptFiles: draft.receiptFiles || [],
        itemFiles: draft.itemFiles || [],
      });
      await fetchActiveJobs();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to upload receipts.');
    } finally {
      setSubmitting(false);
    }
  };

  // Stage 4 Submit: Upload Before & After Proof to Cloudinary
  const handleSubmitProof = async () => {
    try {
      setSubmitting(true);
      await workerSubmitCompletionProofApi(activeJob._id, {
        beforeFile: draft.beforeFile,
        afterFile: draft.afterFile,
        executionNotes: draft.executionNotes || '',
      });
      await fetchActiveJobs();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit completion proof.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center text-xs font-mono text-slate-400">
        Loading active job execution workspace...
      </div>
    );
  }

  if (!activeJob) {
    return (
      <div className="p-10 bg-slate-900 border border-slate-800 rounded-2xl text-center space-y-3">
        <p className="text-sm font-bold text-white">No Accepted Directives in Collation</p>
        <p className="text-xs text-slate-400">
          Accept a dispatched work directive first to begin inspection and material quotation.
        </p>
        <button
          onClick={() => navigate('/fieldwork/jobs')}
          className="px-4 py-2 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl"
        >
          Go to Dispatched Directives
        </button>
      </div>
    );
  }

  const materialSubtotal =
    stage === 1
      ? (draft.materialItems || []).reduce(
          (acc, item) => acc + (Number(item.qty) || 0) * (Number(item.price) || 0),
          0
        )
      : activeJob.materialSubtotal || 0;

  const rawLaborCharge =
    stage === 1 ? Number(draft.serviceCharge || 0) : activeJob.grossWorkmanship || 0;
  const platformFee = rawLaborCharge * 0.05;
  const netArtisanLabor = rawLaborCharge - platformFee;
  const grandTotalCautionDeduction = materialSubtotal + rawLaborCharge;

  return (
    <div className="space-y-6 animate-fadeIn pb-16 max-w-5xl mx-auto">
      {/* HEADER + CONCURRENT JOB SWITCHER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <button
            onClick={() => navigate('/fieldwork/jobs')}
            className="text-xs font-mono text-slate-400 hover:text-amber-400 flex items-center gap-1 mb-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dispatched Directives</span>
          </button>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Job Execution, Caution Funding & Proof Workspace
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Submit quotation, await Finance material disbursement, upload receipts & completion proof.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={fetchActiveJobs}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300 hover:text-amber-400 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Sync Status
          </button>

          {jobs.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800">
              <span className="text-[10px] font-mono text-slate-400 px-2 flex items-center gap-1">
                <Briefcase className="w-3 h-3 text-amber-400" /> Active:
              </span>
              {jobs.map((j) => (
                <button
                  key={j._id}
                  onClick={() => setSelectedJobId(j._id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all ${
                    j._id === activeJob._id
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {j.jobId}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 5-STAGE STEPPER */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-[11px] font-mono font-semibold">
          {[
            { num: 1, label: '1. Quote & Labor' },
            { num: 2, label: '2. Material Funding' },
            { num: 3, label: '3. Purchase Receipts' },
            { num: 4, label: '4. Before & After' },
            { num: 5, label: '5. Auto Workmanship' },
          ].map((s) => (
            <div
              key={s.num}
              className={`p-2.5 rounded-xl flex flex-col items-center gap-1 transition-all ${
                stage >= s.num
                  ? s.num === 5 && activeJob.status === 'COMPLETED_AND_PAID'
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                  : 'bg-slate-950/50 text-slate-600'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full font-bold flex items-center justify-center text-[10px] ${
                  s.num === 5 && activeJob.status === 'COMPLETED_AND_PAID'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-amber-500 text-slate-950'
                }`}
              >
                {s.num}
              </span>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* TENANT & CLIENT EVIDENCE SUMMARY */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <span className="text-[10px] font-mono text-amber-400 uppercase font-bold">
              {activeJob.issueCategory} • {activeJob.jobId}
            </span>
            <h2 className="text-base font-bold text-white">{activeJob.propertyTitle}</h2>
            <p className="text-xs text-slate-300 flex items-center gap-1.5 mt-1">
              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{activeJob.propertyAddress}</span>
            </p>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl flex flex-col justify-center space-y-1 min-w-[230px]">
            <span className="text-[10px] font-mono text-slate-500 uppercase font-bold">
              Tenant Contact
            </span>
            <span className="text-xs text-white font-bold">{activeJob.tenantName}</span>
            <a
              href={`tel:${activeJob.tenantPhone}`}
              className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1.5 font-mono"
            >
              <Phone className="w-3 h-3" /> {activeJob.tenantPhone}
            </a>
            {activeJob.tenantEmail && (
              <span className="text-[11px] text-slate-400 flex items-center gap-1.5 font-mono">
                <Mail className="w-3 h-3 text-amber-400" /> {activeJob.tenantEmail}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {(activeJob.tenantFaultPhotos || []).length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono text-slate-500 uppercase font-bold block">
                Tenant Fault Photos:
              </span>
              <div className="flex gap-2">
                {activeJob.tenantFaultPhotos.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    alt="Tenant Fault"
                    className="w-14 h-14 rounded-xl object-cover border border-amber-500/30"
                  />
                ))}
              </div>
            </div>
          )}

          {(activeJob.agentInspectionPhotos || []).length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono text-slate-500 uppercase font-bold block">
                Agent On-Site Photos:
              </span>
              <div className="flex gap-2">
                {activeJob.agentInspectionPhotos.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    alt="Agent Site"
                    className="w-14 h-14 rounded-xl object-cover border border-sky-500/30"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* STAGE 1: ITEMIZED MATERIAL & WORKMANSHIP QUOTATION */}
      {stage === 1 && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-bold text-white">
                  1. Required Materials Quotation (Deducted from Tenant Caution Escrow)
                </h3>
              </div>
              <button
                type="button"
                onClick={handleAddItem}
                className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold rounded-xl flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Material</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 font-mono text-[10px] uppercase">
                    <th className="pb-3 pl-1">Material / Part Description</th>
                    <th className="pb-3 w-20">Qty</th>
                    <th className="pb-3 w-32">Unit Price (₦)</th>
                    <th className="pb-3 w-32">Total (₦)</th>
                    <th className="pb-3 w-10 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {(draft.materialItems || []).map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-2">
                        <input
                          type="text"
                          placeholder="e.g. 2-inch PVC Valve"
                          value={item.name}
                          onChange={(e) =>
                            handleUpdateItem(item.id, 'name', e.target.value)
                          }
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                        />
                      </td>
                      <td className="py-2.5 pr-2">
                        <input
                          type="number"
                          min="1"
                          value={item.qty}
                          onChange={(e) =>
                            handleUpdateItem(item.id, 'qty', e.target.value)
                          }
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-xs font-mono text-white text-center focus:outline-none focus:border-amber-500"
                        />
                      </td>
                      <td className="py-2.5 pr-2">
                        <input
                          type="number"
                          min="0"
                          value={item.price}
                          onChange={(e) =>
                            handleUpdateItem(item.id, 'price', e.target.value)
                          }
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
                        />
                      </td>
                      <td className="py-2.5 font-mono font-bold text-slate-200">
                        ₦{((item.qty || 0) * (item.price || 0)).toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="p-1 text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end text-xs font-mono">
              <span className="text-slate-400">
                Materials Fee to Request First:{' '}
                <strong className="text-amber-400 text-sm font-bold ml-2">
                  ₦{materialSubtotal.toLocaleString()}
                </strong>
              </span>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span>2. Workmanship Fee (Auto-Paid Upon Completion & Tenant Confirmation)</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-mono text-slate-400 block mb-1">
                  Gross Workmanship Charge (₦)
                </label>
                <input
                  type="number"
                  value={draft.serviceCharge || 0}
                  onChange={(e) => updateDraft({ serviceCharge: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm font-mono font-bold text-emerald-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1.5 font-mono text-xs">
                <div className="flex justify-between text-slate-400">
                  <span className="flex items-center gap-1 text-[11px]">
                    <Percent className="w-3.5 h-3.5 text-amber-400" /> Platform Fee (5%):
                  </span>
                  <span className="text-amber-400 font-bold">
                    -₦{platformFee.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300 pt-1 border-t border-slate-800">
                  <span className="text-[11px]">Auto-Paid Workmanship on Sign-Off:</span>
                  <span className="text-emerald-400 font-bold">
                    ₦{netArtisanLabor.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between font-mono">
              <div>
                <span className="text-[10px] text-slate-500 uppercase block font-bold">
                  Total Quotation (Deducted from Tenant Caution Escrow)
                </span>
                <span className="text-xs text-slate-400">
                  Materials (₦{materialSubtotal.toLocaleString()}) + Workmanship (₦
                  {rawLaborCharge.toLocaleString()})
                </span>
              </div>
              <span className="text-2xl font-black text-amber-400">
                ₦{grandTotalCautionDeduction.toLocaleString()}
              </span>
            </div>

            <div>
              <label className="text-[11px] font-mono text-slate-400 block mb-1">
                Technical Inspection Note for Admin & Tenant Verification Call
              </label>
              <textarea
                rows={2}
                value={draft.inspectionNotes || ''}
                onChange={(e) => updateDraft({ inspectionNotes: e.target.value })}
                placeholder="Explain why these parts are needed so Admin can confirm with the tenant..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleSendQuotation}
              className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Routing Quotation to Finance...'
                  : `Send Quotation & Request Material Fee (₦${materialSubtotal.toLocaleString()}) from Finance`}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* STAGE 2: STATIC MATERIAL FUNDING REQUEST GATE */}
      {stage === 2 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              {activeJob.materialFeeStatus === 'MATERIAL_FEE_PAID' ? (
                <Unlock className="w-5 h-5 text-emerald-400" />
              ) : (
                <Lock className="w-5 h-5 text-amber-400" />
              )}
              <div>
                <h2 className="text-base font-bold text-white">
                  Stage 2: Material Fee Disbursement (Caution Escrow Gate)
                </h2>
                <p className="text-xs text-slate-400">
                  Admin calls the tenant to confirm your quotation and Finance disburses the material fee before purchase.
                </p>
              </div>
            </div>

            <span className="px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 animate-spin" />
              Requested • Pending Finance Payment
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs">
            <div>
              <span className="text-[10px] text-slate-500 uppercase block">
                Material Fee Requested
              </span>
              <span className="text-lg font-black text-amber-400">
                ₦{materialSubtotal.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Ref: {activeJob.materialFinanceRequestId}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase block">
                Workmanship Held in Escrow
              </span>
              <span className="text-lg font-black text-slate-200">
                ₦{netArtisanLabor.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Auto-paid after Admin completion sign-off
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase block">
                Disbursement Status
              </span>
              <span className="text-sm font-black block mt-1 text-amber-400">
                PENDING FINANCE APPROVAL
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-slate-300 leading-relaxed">
              This job remains locked on this stage until Admin & Finance mark your{' '}
              <strong className="text-amber-400">₦{materialSubtotal.toLocaleString()}</strong>{' '}
              material fee as <strong>Paid</strong>. Click Sync Status after Finance approves.
            </p>
            <button
              type="button"
              onClick={fetchActiveJobs}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs whitespace-nowrap"
            >
              Check Payment Status
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: UPLOAD STORE RECEIPTS & PURCHASED MATERIALS */}
      {stage === 3 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-amber-400" />
              <h2 className="text-base font-bold text-white">
                Stage 3: Upload Purchase Receipts & Material Photos
              </h2>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-lg">
              ✓ Material Fee Paid: ₦{materialSubtotal.toLocaleString()}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-amber-400" /> 1. Store Receipts
                </span>
                <label className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-amber-400 border border-slate-700 text-[11px] font-bold rounded-lg flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3 h-3" /> + Upload Receipt
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleMultiFileChange('receiptFiles', 'receiptPreviews')}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-2 pt-1 min-h-[64px] items-center">
                {(draft.receiptPreviews || []).map((photo, idx) => (
                  <img
                    key={idx}
                    src={photo}
                    alt="Receipt"
                    className="w-16 h-16 rounded-lg object-cover border border-slate-700"
                  />
                ))}
                {(draft.receiptPreviews || []).length === 0 && (
                  <p className="text-[11px] text-slate-500 italic">
                    Upload at least 1 store receipt photo.
                  </p>
                )}
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-amber-400" /> 2. Purchased Items
                </span>
                <label className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-amber-400 border border-slate-700 text-[11px] font-bold rounded-lg flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3 h-3" /> + Upload Items
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleMultiFileChange('itemFiles', 'itemPreviews')}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-2 pt-1 min-h-[64px] items-center">
                {(draft.itemPreviews || []).map((photo, idx) => (
                  <img
                    key={idx}
                    src={photo}
                    alt="Items"
                    className="w-16 h-16 rounded-lg object-cover border border-slate-700"
                  />
                ))}
                {(draft.itemPreviews || []).length === 0 && (
                  <p className="text-[11px] text-slate-500 italic">
                    Upload at least 1 photo of purchased parts.
                  </p>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={
              submitting ||
              !(draft.receiptFiles || []).length ||
              !(draft.itemFiles || []).length
            }
            onClick={handleUploadReceipts}
            className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span>
              {submitting
                ? 'Uploading Receipts to Cloudinary...'
                : 'Submit Receipts & Proceed to Work Execution'}
            </span>
          </button>
        </div>
      )}

      {/* STAGE 4: BEFORE & AFTER EXECUTION PHOTOS */}
      {stage === 4 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-amber-400" />
              <h2 className="text-base font-bold text-white">
                Stage 4: Upload Completed Work Proof (Sent to Admin Only)
              </h2>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-lg">
              Final Execution Stage
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-950 border-2 border-dashed border-slate-800 rounded-xl p-4 text-center space-y-3">
              <span className="text-xs font-bold text-slate-300 block">
                BEFORE Repair Photo
              </span>
              {draft.beforePreview ? (
                <div className="space-y-2">
                  <img
                    src={draft.beforePreview}
                    alt="Before"
                    className="h-32 mx-auto rounded-lg object-cover border border-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() => updateDraft({ beforeFile: null, beforePreview: null })}
                    className="text-[11px] text-rose-400 hover:underline"
                  >
                    Remove Photo
                  </button>
                </div>
              ) : (
                <label className="cursor-pointer flex flex-col items-center justify-center py-6">
                  <Camera className="w-7 h-7 text-slate-500 mb-1" />
                  <span className="text-xs text-amber-400 font-bold">
                    Upload Before Photo
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleSingleFileChange('beforeFile', 'beforePreview')}
                  />
                </label>
              )}
            </div>

            <div className="bg-slate-950 border-2 border-dashed border-slate-800 rounded-xl p-4 text-center space-y-3">
              <span className="text-xs font-bold text-slate-300 block">
                AFTER Repair Photo (Completed Work)
              </span>
              {draft.afterPreview ? (
                <div className="space-y-2">
                  <img
                    src={draft.afterPreview}
                    alt="After"
                    className="h-32 mx-auto rounded-lg object-cover border border-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() => updateDraft({ afterFile: null, afterPreview: null })}
                    className="text-[11px] text-rose-400 hover:underline"
                  >
                    Remove Photo
                  </button>
                </div>
              ) : (
                <label className="cursor-pointer flex flex-col items-center justify-center py-6">
                  <Camera className="w-7 h-7 text-slate-500 mb-1" />
                  <span className="text-xs text-amber-400 font-bold">
                    Upload After Photo
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleSingleFileChange('afterFile', 'afterPreview')}
                  />
                </label>
              )}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-mono text-slate-400 block mb-1">
              Completion Summary Notes for Admin
            </label>
            <textarea
              rows={2}
              value={draft.executionNotes || ''}
              onChange={(e) => updateDraft({ executionNotes: e.target.value })}
              placeholder="Describe repairs completed and confirm test results..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            type="button"
            disabled={submitting || !draft.beforeFile || !draft.afterFile}
            onClick={handleSubmitProof}
            className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span>
              {submitting
                ? 'Uploading Proof to Admin...'
                : 'Submit Completed Work Proof to Admin'}
            </span>
          </button>
        </div>
      )}

      {/* STAGE 5: ADMIN VERIFICATION & AUTOMATIC WORKMANSHIP PAYOUT */}
      {stage === 5 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl text-center space-y-6">
          <div
            className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto border ${
              activeJob.status === 'COMPLETED_AND_PAID'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
            }`}
          >
            {activeJob.status === 'COMPLETED_AND_PAID' ? (
              <ShieldCheck className="w-8 h-8" />
            ) : (
              <Clock className="w-8 h-8 animate-pulse" />
            )}
          </div>

          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-xl font-bold text-white">
              {activeJob.status === 'COMPLETED_AND_PAID'
                ? 'Job Marked Complete & Workmanship Paid Automatically!'
                : 'Completion Proof Sent — Awaiting Admin Verification Call'}
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              {activeJob.status === 'COMPLETED_AND_PAID' ? (
                <>
                  Admin confirmed satisfaction with{' '}
                  <strong className="text-white">{activeJob.tenantName}</strong> and marked this directive complete. Your net workmanship fee was credited automatically to your wallet.
                </>
              ) : (
                <>
                  Admin is inspecting your Before/After photos and calling{' '}
                  <strong className="text-white">{activeJob.tenantName}</strong> to confirm satisfaction. Once Admin marks the job complete, your workmanship fee is credited automatically—no payout request needed.
                </>
              )}
            </p>
          </div>

          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl max-w-md mx-auto text-left text-xs space-y-2 font-mono">
            <div className="flex justify-between text-slate-400">
              <span>Materials Disbursed Earlier:</span>
              <span className="text-emerald-400">
                ₦{materialSubtotal.toLocaleString()} (Paid)
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Gross Workmanship Fee:</span>
              <span className="text-white">₦{rawLaborCharge.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-amber-400">
              <span>Platform Service Charge (5%):</span>
              <span>-₦{platformFee.toLocaleString()}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-800 text-emerald-400 font-bold text-sm">
              <span>Automatic Workmanship Payout:</span>
              <span>
                ₦{netArtisanLabor.toLocaleString()}{' '}
                {activeJob.status === 'COMPLETED_AND_PAID'
                  ? '(Credited to Wallet)'
                  : '(Pending Admin Sign-Off)'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/fieldwork/dashboard')}
            className="px-6 py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-700 font-bold text-xs rounded-xl transition-all"
          >
            Return to Field Dashboard
          </button>
        </div>
      )}
    </div>
  );
}