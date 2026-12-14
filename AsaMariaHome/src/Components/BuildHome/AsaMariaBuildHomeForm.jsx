import React, { useState } from 'react';
import { PropertyTypeGrid } from './PropertyTypeGrid';
import { ScopeSelector } from './ScopeSelector';
import { BudgetLocationForm } from './BudgetLocationForm';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';

export function AsaMariaBuildHomeForm({ onSubmitSuccess, onCancel }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    propertyType: 'residential',
    scope: 'fresh_build',
    targetLocation: '',
    siteAddress: '',
    budget: '',
    timeline: '',
    architecturalPlan: 'partner_architect',
  });

  const handleFieldChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleNext = () => {
    if (step < 3) {
      setStep(step + 1);
    } else {
      onSubmitSuccess(formData);
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-lg space-y-8 text-white">
      {/* Wizard Step Indicator */}
      <div className="flex items-center justify-between max-w-md mx-auto">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
              step >= s ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-400'
            }`}>
              {step > s ? <Check className="w-4 h-4" /> : s}
            </div>
            <span className={`text-xs font-semibold hidden sm:inline ${step >= s ? 'text-white' : 'text-slate-400'}`}>
              {s === 1 ? 'Property' : s === 2 ? 'Scope' : 'Budget & Location'}
            </span>
          </div>
        ))}
      </div>

      {/* Dynamic Form Step */}
      <div className="min-h-[300px]">
        {step === 1 && (
          <PropertyTypeGrid
            selectedType={formData.propertyType}
            onSelect={(val) => handleFieldChange('propertyType', val)}
          />
        )}
        {step === 2 && (
          <ScopeSelector
            selectedScope={formData.scope}
            onSelect={(val) => handleFieldChange('scope', val)}
          />
        )}
        {step === 3 && (
          <BudgetLocationForm
            formData={formData}
            onChange={handleFieldChange}
            scope={formData.scope}
          />
        )}
      </div>

      {/* Step Actions */}
      <div className="flex items-center justify-between pt-6 border-t border-slate-800">
        <button
          type="button"
          onClick={step === 1 ? onCancel : () => setStep(step - 1)}
          className="px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white transition-colors flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" /> {step === 1 ? 'Cancel' : 'Previous'}
        </button>

        <button
          type="button"
          onClick={handleNext}
          className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-md transition-all flex items-center gap-2"
        >
          {step === 3 ? 'Submit Building Request' : 'Next Step'} <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}