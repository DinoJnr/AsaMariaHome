import React from 'react';
import { ShieldCheck, Percent, Building, Award, Sparkles, CheckCircle2 } from 'lucide-react';
import { SiteImage } from '../PropertyTypeViewDetails/SiteImage';
import { SITE_IMAGES } from '../PropertyTypeViewDetails/siteImages';

export function AsaMariaWhyChooseUs() {
  const features = [
    { title: 'Escrow Protected', desc: 'Funds released only upon full title & inspection verification.', icon: ShieldCheck },
    { title: 'Flexible Financing', desc: 'Custom mortgage options & structured installment plans.', icon: Percent },
    { title: '10,000+ Verified Units', desc: 'Strict anti-fraud checks—zero duplicate or fake listings.', icon: Building },
    { title: 'Certified Consultation', desc: 'Dedicated legal advisors & accredited estate managers.', icon: Award },
  ];

  const stats = [
    { value: '₦25B+', label: 'Secured Transactions', highlight: true },
    { value: '50K+', label: 'Satisfied Clients', highlight: false },
    { value: '100%', label: 'Title Verification Rate', highlight: false },
    { value: '4.9 ★', label: 'Client Trust Rating', highlight: true },
  ];

  return (
    <section className="relative my-16 bg-gradient-to-br from-slate-950 via-slate-900 to-brand-950 text-white rounded-3xl p-6 sm:p-10 lg:p-14 shadow-2xl border border-slate-800/80 overflow-hidden max-w-7xl mx-auto">
      {/* BACKGROUND GLOW ACCENTS */}
      <SiteImage src={SITE_IMAGES.why} />
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/95 via-slate-900/90 to-brand-950/85 pointer-events-none" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10">
        
        {/* LEFT COLUMN: VALUE PROPOSITION & FEATURES */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* HEADER */}
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-mono font-bold uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5" />
              Why Choose Us
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-[1.15] tracking-tight">
              Benefits of Our Real Estate Platform: <br />
              <span className="bg-gradient-to-r from-brand-400 via-brand-300 to-emerald-400 bg-clip-text text-transparent">
                Your Key to Peace of Mind
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
              Every transaction on AsaMaria is backed by an automated Escrow protection framework, mandatory title verification, and dedicated agent support across Lagos, Abuja, and Port Harcourt.
            </p>
          </div>

          {/* FEATURE GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div 
                  key={idx} 
                  className="group flex items-start gap-3.5 bg-slate-800/40 border border-slate-700/50 hover:border-brand-500/40 p-4 rounded-2xl backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-slate-800/60 shadow-lg shadow-black/20"
                >
                  <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-400 group-hover:bg-brand-500 group-hover:text-white transition-colors shrink-0 mt-0.5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      {feat.title}
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* BOTTOM GUARANTEE BANNER */}
          <div className="pt-2 flex items-center gap-2 text-[11px] font-medium text-slate-400 border-t border-slate-800/80">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Guaranteed zero risk with our 100% money-back escrow protection clause.</span>
          </div>

        </div>

        {/* RIGHT COLUMN: STATS METRICS GRID */}
        <div className="lg:col-span-5">
          <div className="relative p-6 sm:p-8 rounded-3xl bg-slate-800/30 border border-slate-700/60 backdrop-blur-xl shadow-2xl space-y-6">
            <div className="text-center sm:text-left">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest block">
                Platform Performance
              </span>
              <h3 className="text-lg font-extrabold text-white mt-0.5">
                Numbers That Build Trust
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {stats.map((stat, idx) => (
                <div 
                  key={idx} 
                  className={`p-4 sm:p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${
                    stat.highlight 
                      ? 'bg-brand-950/40 border-brand-500/30 shadow-lg shadow-brand-950/50' 
                      : 'bg-slate-900/60 border-slate-800'
                  }`}
                >
                  <p className={`text-2xl sm:text-3xl lg:text-4xl font-black font-mono tracking-tight ${
                    stat.highlight ? 'text-brand-400' : 'text-white'
                  }`}>
                    {stat.value}
                  </p>
                  <p className="text-[11px] text-slate-400 font-medium mt-1 leading-snug">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {/* DECORATIVE BADGE */}
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
              <span className="text-[10px] font-mono text-slate-400">
                Audited Real Estate Escrow Operator in Nigeria
              </span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}