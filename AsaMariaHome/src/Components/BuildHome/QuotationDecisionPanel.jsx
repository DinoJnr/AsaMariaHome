import React, { useState } from 'react';
import { Download, CheckCircle2, XCircle, MessageSquare, ShieldAlert, ArrowRight } from 'lucide-react';

export function QuotationDecisionPanel({ project, onAccept, onReject, onNegotiate }) {
  const [showNegotiateModal, setShowNegotiateModal] = useState(false);
  const [proposedFeePercent, setProposedFeePercent] = useState('10');
  const [negotiationNotes, setNegotiationNotes] = useState('');

  // Calculations based on direct cost + service charge
  const directCost = Number(project.budget) || 400000000;
  const serviceFeePercent = Number(project.serviceFeePercent) || 12.5;
  const serviceCharge = directCost * (serviceFeePercent / 100);
  const totalContractCost = directCost + serviceCharge;

  const handleNegotiateSubmit = (e) => {
    e.preventDefault();
    onNegotiate({
      proposedFeePercent,
      negotiationNotes,
    });
    setShowNegotiateModal(false);
  };

  return (
    <div className="space-y-6 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
      
      {/* HEADER & PDF DOWNLOAD */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase text-brand-600 bg-brand-50 px-2 py-0.5 rounded">
            Stage 2: Quotation Audit Complete
          </span>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Official BOQ & Service Charge Breakdown</h2>
          <p className="text-xs text-slate-500">Ticket ID: #{project.id}</p>
        </div>

        <button
          onClick={() => alert('Downloading official BOQ assessment PDF...')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Download className="w-4 h-4 text-brand-600" /> Download PDF Quote
        </button>
      </div>

      {/* PRICE ITEMIZATION TABLE */}
      <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl space-y-3 text-xs">
        <div className="flex justify-between text-slate-600">
          <span>Estimated Direct Construction & Material Cost</span>
          <span className="font-semibold text-slate-900 font-mono">₦{directCost.toLocaleString()}</span>
        </div>
        
        <div className="flex justify-between text-slate-600">
          <span>AsaMaria Management & Supervision Fee ({serviceFeePercent}%)</span>
          <span className="font-semibold text-slate-900 font-mono">₦{serviceCharge.toLocaleString()}</span>
        </div>

        <div className="pt-3 border-t border-slate-200 flex justify-between text-sm font-bold text-slate-900">
          <span>Total Project Contract Value (Cost + Fee)</span>
          <span className="text-brand-600 font-mono">₦{totalContractCost.toLocaleString()}</span>
        </div>
      </div>

      {/* STATUS-SPECIFIC DECISION ACTIONS */}
      {project.status === 'Quotation Sent' && (
        <div className="p-5 bg-slate-900 text-white rounded-2xl space-y-4">
          <div>
            <h4 className="text-sm font-bold">Review & Response Required</h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Review our terms above. You can accept to unlock funding, propose a revised management fee, or cancel.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <button
              onClick={onAccept}
              className="py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" /> Accept Terms & Proceed
            </button>

            <button
              onClick={() => setShowNegotiateModal(true)}
              className="py-3 px-4 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs rounded-xl border border-amber-500/30 transition-all flex items-center justify-center gap-2"
            >
              <MessageSquare className="w-4 h-4" /> Negotiate / Counter
            </button>

            <button
              onClick={onReject}
              className="py-3 px-4 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold text-xs rounded-xl border border-red-500/20 transition-all flex items-center justify-center gap-2"
            >
              <XCircle className="w-4 h-4" /> Decline & Cancel Ticket
            </button>
          </div>
        </div>
      )}

      {/* PENDING NEGOTIATION NOTICE */}
      {project.status === 'Under Negotiation' && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 space-y-2">
          <div className="flex items-center gap-2 font-bold text-amber-800">
            <ShieldAlert className="w-4 h-4" />
            <span>Counter-Offer Under Review by Admin Team</span>
          </div>
          <p className="leading-relaxed">
            You requested a service charge reduction to <strong>{project.proposedFeePercent}%</strong>. Our team is auditing the project scale and will update the quotation or contact you directly.
          </p>
        </div>
      )}

      {/* NEGOTIATION MODAL */}
      {showNegotiateModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 text-slate-900 shadow-2xl">
            <h3 className="text-base font-bold">Negotiate Service Charge</h3>
            <p className="text-xs text-slate-500">
              For high-value projects, you can request an adjusted management fee percentage.
            </p>

            <form onSubmit={handleNegotiateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="font-bold block mb-1">Proposed Service Charge (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={proposedFeePercent}
                  onChange={(e) => setProposedFeePercent(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-600 font-mono"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">Reason / Negotiation Notes</label>
                <textarea
                  rows={3}
                  placeholder="e.g. Due to the high multi-billion budget, we propose a lower management percentage..."
                  value={negotiationNotes}
                  onChange={(e) => setNegotiationNotes(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNegotiateModal(false)}
                  className="px-4 py-2 text-slate-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-brand-600 text-white rounded-xl font-bold"
                >
                  Submit Counter-Offer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}