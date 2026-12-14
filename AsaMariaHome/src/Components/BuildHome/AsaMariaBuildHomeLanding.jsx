import React from 'react';
import { ShieldCheck, HardHat, FileCheck2, ArrowRight, Sparkles, LayoutDashboard } from 'lucide-react';
import { SiteImage } from '../PropertyTypeViewDetails/SiteImage';
import { SITE_IMAGES } from '../PropertyTypeViewDetails/siteImages';

export function AsaMariaBuildHomeLanding({ onStartProject, hasBookings, onViewDashboard }) {
  const img = SITE_IMAGES.build;

  const pillars = [
    {
      icon: ShieldCheck,
      title: 'Scam-Free Escrow',
      text: 'Funds are released strictly per milestone after our certified COREN partner engineers verify physical site completion.',
      image: img.pillars[0],
    },
    {
      icon: FileCheck2,
      title: '3-Tier Transparent BOQ',
      text: 'Receive comprehensive Base, Standard Executive, and Exclusive material & labor breakdowns directly on your dashboard.',
      image: img.pillars[1],
    },
    {
      icon: HardHat,
      title: 'Verified Construction Partners',
      text: 'No direct artisan side deals or cost markups. Every project is executed by CAC & COREN-verified partner firms.',
      image: img.pillars[2],
    },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-10">
      {/* Hero Section */}
      <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl p-8 sm:p-14 lg:p-20 relative overflow-hidden shadow-xl">
        <SiteImage src={img.hero} eager />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-slate-950/50 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent pointer-events-none" />
        <div className="absolute -right-12 -bottom-12 w-72 h-72 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-2xl space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5" /> Direct Managed Construction
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-white">
            Build Your Dream Property Without Fraud or Cost Inflation.
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            From bungalows and duplexes to shopping complexes and estates. We manage verified land sourcing, 3-tier transparent BOQs, and milestone-backed escrow payments.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={onStartProject}
              className="px-6 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold shadow-lg transition-all flex items-center gap-2"
            >
              Start Your Construction Brief <ArrowRight className="w-4 h-4" />
            </button>
            {hasBookings && (
              <button
                onClick={onViewDashboard}
                className="px-6 py-3.5 rounded-2xl bg-slate-950/80 hover:bg-slate-800 text-white text-sm font-bold transition-all flex items-center gap-2 border border-slate-700 backdrop-blur-sm"
              >
                <LayoutDashboard className="w-4 h-4 text-amber-400" /> View Existing Projects
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Feature Pillars: Mobile Carousel / Desktop Grid */}
      <div className="flex md:grid md:grid-cols-3 gap-6 overflow-x-auto snap-x snap-mandatory pb-4 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0 scrollbar-none">
        {pillars.map(({ icon: Icon, title, text, image }) => (
          <div
            key={title}
            className="group flex-none w-[82vw] max-w-[300px] md:w-auto snap-center rounded-3xl bg-slate-900 border border-slate-800 shadow-lg hover:border-slate-700 hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col justify-between"
          >
            <div className="relative h-44 bg-slate-950 overflow-hidden">
              <SiteImage src={image} className="transition-transform duration-700 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
              <div className="absolute -bottom-5 left-6 w-11 h-11 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-lg ring-4 ring-slate-900">
                <Icon className="w-5 h-5" />
              </div>
            </div>
            <div className="p-6 pt-9 space-y-2 flex-1">
              <h3 className="text-base font-bold text-white group-hover:text-amber-400 transition-colors">{title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}