import React from 'react';
import { Search, Calendar, Video, ShieldCheck, Sparkles } from 'lucide-react';
import { SiteImage } from '../PropertyTypeViewDetails/SiteImage';
import { SITE_IMAGES } from '../PropertyTypeViewDetails/siteImages';

export function AsaMariaOurProcess() {
  const steps = [
    { 
      num: '01', 
      title: 'Discover Property', 
      desc: 'Browse our curated catalog of verified properties, land, and short-let apartments.', 
      icon: Search 
    },
    { 
      num: '02', 
      title: 'Schedule Visit', 
      desc: 'Book an in-person or 3D virtual walkthrough at a time that works best for you.', 
      icon: Calendar 
    },
    { 
      num: '03', 
      title: 'Property Inspection', 
      desc: 'Inspect the location with a certified AsaMaria legal advisor and property agent.', 
      icon: Video 
    },
    { 
      num: '04', 
      title: 'Finalize & Escrow', 
      desc: 'Complete payment safely. Funds stay in escrow until key handover & title registration.', 
      icon: ShieldCheck,
      highlight: true
    },
  ];

  return (
    <section className="my-16 space-y-10 max-w-7xl mx-auto px-4">
      {/* SECTION HEADER */}
      <div className="text-center max-w-lg mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-mono font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          Seamless Journey
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          How AsaMaria Works
        </h2>
        <p className="text-slate-500 text-xs sm:text-sm">
          Four simple steps from property discovery to secure escrow deal closure.
        </p>
      </div>

      {/* PROCESS STEPS: Mobile Carousel / Desktop Grid */}
      <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-6 overflow-x-auto snap-x snap-mandatory pb-4 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <div
              key={idx}
              className={`group flex-none w-[82vw] max-w-[300px] sm:w-auto snap-center bg-white border rounded-3xl overflow-hidden text-center transition-all duration-300 hover:-translate-y-1.5 ${
                step.highlight
                  ? 'border-brand-500/50 shadow-xl shadow-brand-500/5 ring-1 ring-brand-500/20'
                  : 'border-slate-200/80 shadow-sm hover:shadow-xl hover:border-brand-300'
              }`}
            >
              {/* STEP PHOTO */}
              <div className="relative h-36 bg-gradient-to-br from-slate-200 to-slate-300">
                <SiteImage
                  src={SITE_IMAGES.process[idx]}
                  className="transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 to-transparent" />
                {/* STEP NUMBER BADGE */}
                <span className="absolute top-3 left-3 bg-slate-900 text-white text-[10px] font-mono font-black rounded-full w-6 h-6 flex items-center justify-center border-2 border-white shadow-md">
                  {step.num}
                </span>
              </div>

              <div className="px-6 pb-6 space-y-3">
                {/* ICON OVERLAP */}
                <div
                  className={`-mt-7 relative w-14 h-14 mx-auto rounded-2xl flex items-center justify-center border-4 border-white transition-all duration-300 ${
                    step.highlight
                      ? 'bg-gradient-to-br from-brand-600 to-emerald-600 text-white shadow-lg shadow-brand-600/30'
                      : 'bg-brand-50 text-brand-600 group-hover:bg-brand-600 group-hover:text-white'
                  }`}
                >
                  <Icon className="w-6 h-6" />
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-extrabold text-slate-900 text-base group-hover:text-brand-600 transition-colors">
                    {step.title}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}