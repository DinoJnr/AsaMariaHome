import React from 'react';
import { Hammer, Compass, Wrench } from 'lucide-react';

export function ScopeSelector({ selectedScope, onSelect }) {
  const scopes = [
    {
      id: 'fresh_build',
      label: 'Fresh Build (From Scratch)',
      icon: Hammer,
      desc: 'Complete turn-key design, planning, foundation, structural erection, and finishing.',
    },
    {
      id: 'structural_completion',
      label: 'Complete Existing Structure',
      icon: Wrench,
      desc: 'Audit and complete an ongoing uncompleted project (e.g., carcass, blockwork, or roofing level).',
    },
    {
      id: 'land_and_build',
      label: 'Source Land + Build',
      icon: Compass,
      desc: 'AsaMaria will source verified land in your target area, handle title search, and build.',
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold text-white">Select Project Scope</h3>
        <p className="text-xs text-slate-300">Specify the current phase or level of assistance you require.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {scopes.map((scope) => {
          const Icon = scope.icon;
          const isSelected = selectedScope === scope.id;
          return (
            <button
              key={scope.id}
              type="button"
              onClick={() => onSelect(scope.id)}
              className={`p-4 rounded-2xl border text-left transition-all flex flex-col gap-3 ${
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
                <h4 className="text-sm font-bold text-white">{scope.label}</h4>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{scope.desc}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}