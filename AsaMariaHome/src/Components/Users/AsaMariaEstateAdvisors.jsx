import React from 'react';
import { Plus, Phone, Mail } from 'lucide-react';

export function AsaMariaEstateAdvisors() {
  const advisors = [
    { name: 'Leslie Alexander', role: 'Real Estate Agent', listings: '103 Listings', phone: '+1234567890', email: 'leslie@asamaria.com' },
    { name: 'Bessie Cooper', role: 'Real Estate Agent', listings: '147 Listings', phone: '+1234567891', email: 'bessie@asamaria.com' },
    { name: 'Annette Black', role: 'Real Estate Agent', listings: '89 Listings', phone: '+1234567892', email: 'annette@asamaria.com' },
  ];

  return (
    <section className="my-16 space-y-6 max-w-7xl mx-auto px-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-mono text-brand-600 uppercase tracking-widest font-semibold">— Our Agents</span>
          <h2 className="text-2xl font-extrabold text-slate-900">Your Trusted Real Estate Advisors</h2>
        </div>
        <button className="text-xs font-bold text-brand-600 hover:underline flex items-center gap-1">
          See All Agents <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* ADVISORS: Mobile Carousel / Desktop Grid */}
      <div className="flex md:grid md:grid-cols-3 gap-6 overflow-x-auto snap-x snap-mandatory pb-4 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0 scrollbar-none">
        {advisors.map((advisor, idx) => (
          <div 
            key={idx} 
            className="flex-none w-[85vw] max-w-[320px] md:w-auto snap-center bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-4 hover:shadow-md transition-all"
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-slate-200 shrink-0 overflow-hidden">
                <img 
                  src={`https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=60`} 
                  alt={advisor.name} 
                  className="w-full h-full object-cover" 
                />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-mono font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-md">
                  {advisor.listings}
                </span>
                <h3 className="font-bold text-slate-800 text-sm truncate mt-1">{advisor.name}</h3>
                <p className="text-xs text-slate-400">{advisor.role}</p>
              </div>
            </div>

            {/* QUICK CONTACT ACTIONS */}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <a
                href={`tel:${advisor.phone}`}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-slate-50 text-slate-700 hover:bg-brand-50 hover:text-brand-600 text-xs font-semibold transition-colors"
              >
                <Phone className="w-3.5 h-3.5" /> Call
              </a>
              <a
                href={`mailto:${advisor.email}`}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-slate-50 text-slate-700 hover:bg-brand-50 hover:text-brand-600 text-xs font-semibold transition-colors"
              >
                <Mail className="w-3.5 h-3.5" /> Email
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}