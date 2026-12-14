import React from 'react';
import { MapPin, DollarSign, Calendar, UploadCloud, DraftingCompass } from 'lucide-react';

export function BudgetLocationForm({ formData, onChange, scope }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-bold text-white">Location, Architecture & Financial Scope</h3>
        <p className="text-xs text-slate-300">Provide land details, architectural plan preference, and target budget.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Architectural Plan Choice */}
        <div className="space-y-2 md:col-span-2">
          <label className="text-xs font-mono text-slate-300 flex items-center gap-1.5">
            <DraftingCompass className="w-4 h-4 text-amber-400" /> Architectural Plan Status
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: 'has_plan', label: 'I Have Existing Plans', desc: 'Upload PDF / CAD drawings' },
              { id: 'partner_architect', label: 'Assign AsaMaria Architect', desc: 'We draft layout & 3D models' },
              { id: 'not_needed', label: 'Self-Sourcing / Later', desc: 'Provide plans in person later' }
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange('architecturalPlan', opt.id)}
                className={`p-3 rounded-xl border text-left text-xs transition-all ${
                  formData.architecturalPlan === opt.id
                    ? 'border-amber-500 bg-amber-500/15 text-white font-bold'
                    : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="font-bold text-white">{opt.label}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Upload Drawing if User Has Plan */}
        {formData.architecturalPlan === 'has_plan' && (
          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-mono text-slate-300 flex items-center gap-1.5">
              <UploadCloud className="w-4 h-4 text-amber-400" /> Upload Blueprint (PDF/CAD)
            </label>
            <div className="border-2 border-dashed border-slate-700 hover:border-amber-500 rounded-2xl p-4 text-center cursor-pointer transition-colors bg-slate-950">
              <UploadCloud className="w-6 h-6 mx-auto text-amber-400 mb-1" />
              <p className="text-xs text-white font-medium">Click to select architectural drawing file</p>
              <p className="text-[10px] text-slate-400">PDF, DWG, PNG up to 15MB</p>
            </div>
          </div>
        )}

        {/* Target Sourcing / Address */}
        {scope === 'land_and_build' ? (
          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-mono text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-amber-400" /> Target Land Sourcing Area
            </label>
            <input
              type="text"
              placeholder="e.g. Lekki Phase 1, Lagos or Epe Corridor, Lagos"
              value={formData.targetLocation || ''}
              onChange={(e) => onChange('targetLocation', e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:border-amber-500 outline-none"
            />
          </div>
        ) : (
          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-mono text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-amber-400" /> Project Site Address
            </label>
            <input
              type="text"
              placeholder="Exact site address where construction will take place"
              value={formData.siteAddress || ''}
              onChange={(e) => onChange('siteAddress', e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:border-amber-500 outline-none"
            />
          </div>
        )}

        {/* Budget */}
        <div className="space-y-2">
          <label className="text-xs font-mono text-slate-300 flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-amber-400" /> Estimated Budget Target (₦)
          </label>
          <input
            type="number"
            placeholder="e.g. 45000000"
            value={formData.budget || ''}
            onChange={(e) => onChange('budget', e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white font-mono placeholder-slate-500 focus:border-amber-500 outline-none"
          />
        </div>

        {/* Timeline */}
        <div className="space-y-2">
          <label className="text-xs font-mono text-slate-300 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-amber-400" /> Desired Completion Frame
          </label>
          <select
            value={formData.timeline || ''}
            onChange={(e) => onChange('timeline', e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:border-amber-500 outline-none"
          >
            <option value="">Select Timeline</option>
            <option value="3_6_months">3 – 6 Months</option>
            <option value="6_12_months">6 – 12 Months</option>
            <option value="12_plus_months">12+ Months</option>
          </select>
        </div>
      </div>
    </div>
  );
}