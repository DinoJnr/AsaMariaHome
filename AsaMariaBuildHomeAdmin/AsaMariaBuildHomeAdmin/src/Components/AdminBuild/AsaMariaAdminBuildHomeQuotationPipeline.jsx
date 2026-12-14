import React, { useState, useEffect, useCallback } from 'react';
import {
  Send,
  CheckCircle2,
  Loader2,
  ClipboardList,
  Download,
  Clock,
  Layers,
} from 'lucide-react';
import {
  getAllAdminBuildProjectsApi,
  publishThreeTierQuoteApi,
} from '../../api/buildConsultingApi/buildConsulting.api';
import { downloadBoqPdfDocument } from '../../utils/boqPdfGenerator';

export function AsaMariaAdminBuildHomeQuotationPipeline() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dispatchingId, setDispatchingId] = useState(null);

  const loadPipeline = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAllAdminBuildProjectsApi();
      const all = res?.data?.projects || [];
      const pipelineProjects = all.filter((p) =>
        ['Partner Assigned & In Review', 'Partner Quote Submitted', 'Quotation Ready'].includes(
          p.status
        )
      );
      setItems(pipelineProjects);
    } catch (err) {
      console.error('Failed to load quotation pipeline:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPipeline();
  }, [loadPipeline]);

  const handleDispatchToClient = async (item) => {
    setDispatchingId(item._id);
    try {
      const res = await publishThreeTierQuoteApi(item._id, {
        tiers: item.tiers,
        serviceChargePercent: item.serviceChargePercent || 12.5,
      });

      setItems((prev) => prev.map((p) => (p._id === item._id ? res.data : p)));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to dispatch quotation to client.');
    } finally {
      setDispatchingId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 flex items-center justify-center gap-2 text-xs">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading quotation pipeline...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Quotation Pipeline & 3-Tier BOQ Dispatch</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Once a Consulting Partner completes and submits their 3-Tier BOQ (Base, Standard Executive, Exclusive), the generated document appears here for Admin review, PDF download, and dispatch to the client.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200">
          <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-xs font-bold text-slate-600">No active quotations in pipeline</p>
          <p className="text-[11px] text-slate-400">
            Route incoming consulting requests to a partner firm to begin BOQ preparation.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const margin = Number(item.serviceChargePercent || 12.5);
            const feeMult = 1 + margin / 100;
            const hasPartnerQuote = Boolean(
              item.tiers?.medium?.directCost || item.tiers?.base?.directCost
            );
            const isDispatched = item.status === 'Quotation Ready';

            return (
              <div
                key={item._id}
                className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-brand-600">
                        {item.ticketId}
                      </span>
                      {item.quoteReferenceCode && (
                        <span className="text-[10px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                          {item.quoteReferenceCode}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">{item.clientName}</h3>
                    <p className="text-xs text-slate-500">
                      {item.title} • Partner:{' '}
                      <strong className="text-slate-800">
                        {item.quotingPartner?.companyName || 'Assigned Engineering Partner'}
                      </strong>
                    </p>
                  </div>

                  {isDispatched ? (
                    <span className="px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Dispatched to Client Portal
                    </span>
                  ) : hasPartnerQuote ? (
                    <span className="px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200">
                      <Layers className="w-3.5 h-3.5" />
                      Partner 3-Tier BOQ Ready to Dispatch
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 border border-amber-200">
                      <Clock className="w-3.5 h-3.5" />
                      Awaiting Consulting Partner BOQ Submission
                    </span>
                  )}
                </div>

                {!hasPartnerQuote ? (
                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900">
                    Assigned to{' '}
                    <strong>{item.quotingPartner?.companyName || 'Consulting Partner'}</strong>. The 3-tier quotation document will automatically appear here as soon as the partner submits their BOQ from their Tiered Quotation Engine.
                  </div>
                ) : (
                  <>
                    {/* 3-TIER GENERATED SUMMARY CARDS */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      {['base', 'medium', 'exclusive'].map((tierKey) => {
                        const t = item.tiers?.[tierKey];
                        if (!t) return null;
                        const totalWithFee = Math.round(Number(t.directCost || 0) * feeMult);
                        return (
                          <div
                            key={tierKey}
                            className={`p-4 rounded-2xl border space-y-1.5 ${
                              tierKey === 'medium'
                                ? 'bg-slate-900 text-white border-slate-800'
                                : 'bg-slate-50 text-slate-900 border-slate-200'
                            }`}
                          >
                            <span
                              className={`text-[10px] font-mono font-bold uppercase block ${
                                tierKey === 'medium' ? 'text-brand-400' : 'text-slate-500'
                              }`}
                            >
                              {t.label}
                            </span>
                            <p
                              className={`font-mono font-black text-base ${
                                tierKey === 'medium' ? 'text-brand-400' : 'text-slate-900'
                              }`}
                            >
                              ₦{totalWithFee.toLocaleString()}
                            </p>
                            <p
                              className={`text-[10px] ${
                                tierKey === 'medium' ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              Direct BOQ: ₦{Number(t.directCost || 0).toLocaleString()} (+{margin}% Fee)
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    {item.consultantRemarks && (
                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                        <strong className="text-slate-900">Consultant Remarks:</strong>{' '}
                        {item.consultantRemarks}
                      </div>
                    )}

                    {/* DOWNLOAD GENERATED PDF & DISPATCH TO CLIENT */}
                    <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => downloadBoqPdfDocument(item, 'ALL')}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-2 border border-slate-300 transition-all"
                      >
                        <Download className="w-4 h-4 text-brand-600" />
                        <span>Download Generated 3-Tier BOQ PDF</span>
                      </button>

                      <button
                        onClick={() => handleDispatchToClient(item)}
                        disabled={isDispatched || dispatchingId === item._id}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-bold transition-all inline-flex items-center justify-center gap-2 shadow-md shadow-brand-600/20"
                      >
                        {dispatchingId === item._id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        {isDispatched
                          ? 'Dispatched to Client Portal'
                          : 'Dispatch 3-Tier Quote to Client'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}