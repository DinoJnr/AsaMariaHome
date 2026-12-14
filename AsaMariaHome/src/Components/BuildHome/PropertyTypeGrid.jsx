import React from 'react';
import { Home, Building2, Store, Landmark, Factory, ShieldAlert } from 'lucide-react';

export function PropertyTypeGrid({ selectedType, onSelect }) {
  const propertyTypes = [
    { id: 'residential', label: 'Residential House', icon: Home, desc: 'Bungalows, Duplexes, Terraces & Villas' },
    { id: 'shopping_complex', label: 'Shopping Complex', icon: Store, desc: 'Plazas, Malls & Retail Outlets' },
    { id: 'estate', label: 'Housing Estate', icon: Building2, desc: 'Gated Communities & Multi-Unit Blocks' },
    { id: 'commercial', label: 'Commercial Office', icon: Landmark, desc: 'Office Towers & Business Centers' },
    { id: 'industrial', label: 'Warehouse / Factory', icon: Factory, desc: 'Industrial Buildings & Storage Sets' },
    { id: 'other', label: 'Other Construction', icon: ShieldAlert, desc: 'Schools, Event Halls, Recreation Facilities' },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold text-white">Select Construction Property Type</h3>
        <p className="text-xs text-slate-300">Choose the category of structure you intend to construct or complete.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {propertyTypes.map((type) => {
          const Icon = type.icon;
          const isSelected = selectedType === type.id;
          return (
            <button
              key={type.id}
              type="button"
              onClick={() => onSelect(type.id)}
              className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 ${
                isSelected
                  ? 'border-amber-500 bg-amber-500/15 ring-2 ring-amber-500/30'
                  : 'border-slate-800 bg-slate-950 hover:border-slate-700'
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isSelected ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-amber-400 border border-slate-800'
              }`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">{type.label}</h4>
                <p className="text-xs text-slate-300 mt-0.5">{type.desc}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}