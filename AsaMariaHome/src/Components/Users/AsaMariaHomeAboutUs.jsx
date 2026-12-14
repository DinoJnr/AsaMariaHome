import React from 'react';
import {
  ShieldCheck,
  Building2,
  HardHat,
  Wallet,
  Check,
  ArrowRight,
  PhoneCall,
  TrendingUp,
  Layers,
  Search,
  Quote,
  BadgeCheck,
  Zap,
  ShieldAlert,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { SiteImage } from '../PropertyTypeViewDetails/SiteImage';
import { SITE_IMAGES } from '../PropertyTypeViewDetails/siteImages';

export function AsaMariaHomeAboutUs() {
  const img = SITE_IMAGES.about;

  const stats = [
    { label: 'Agent Commission Capped', value: '2% - 5%', desc: 'Say goodbye to 30%–50% extortion' },
    { label: 'Refundable Security Deposit', value: '100%', desc: 'Fully returned upon property inspection' },
    { label: 'Construction Management Fee', value: '10 - 15%', desc: 'Fixed, transparent builder oversight' },
    { label: 'Identity Verification Rate', value: '100%', desc: 'Strict NIN, BVN & CAC database checks' },
  ];

  const coreServices = [
    {
      icon: Building2,
      title: 'Verified Property Listings',
      description: 'Explore apartments, short-lets, and commercial spaces uploaded directly by authenticated owners and verified agents.',
      tag: 'Rentals & Sales',
      accent: 'from-blue-500 to-indigo-600',
      image: img.services[0],
    },
    {
      icon: HardHat,
      title: 'Build Your Dream Home',
      description: 'Connect with certified architects, engineers, and artisans. Track live construction milestones and budgets inside the app.',
      tag: 'Development',
      accent: 'from-amber-500 to-orange-600',
      image: img.services[1],
    },
    {
      icon: Wallet,
      title: '20% Refundable Deposit Wallet',
      description: 'An escrow-backed annual maintenance deposit that protects landlord investments while guaranteeing fair tenant refunds.',
      tag: 'Escrow System',
      accent: 'from-emerald-500 to-teal-600',
      image: img.services[2],
    },
    {
      icon: ShieldCheck,
      title: 'AI & Manual Fraud Prevention',
      description: 'Every land deed, photo upload, and user identity undergoes multi-layer verification to eliminate rental scams completely.',
      tag: 'Security First',
      accent: 'from-purple-500 to-pink-600',
      image: img.services[3],
    },
  ];

  const ComparisonRow = ({ issue, solution }) => (
    <div className="grid md:grid-cols-2 gap-4 p-5 rounded-2xl bg-slate-900/70 backdrop-blur-md border border-slate-700/60 hover:border-slate-500 transition-all">
      <div className="flex items-start gap-3 text-rose-300">
        <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-400/80 block mb-0.5">The Old Way</span>
          <p className="text-xs sm:text-sm font-medium text-slate-300">{issue}</p>
        </div>
      </div>
      <div className="flex items-start gap-3 text-emerald-300 border-t md:border-t-0 md:border-l border-slate-700/60 pt-3 md:pt-0 md:pl-4">
        <Check className="w-5 h-5 shrink-0 mt-0.5 text-emerald-400 stroke-[3]" />
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400/80 block mb-0.5">The AsaMaria Fix</span>
          <p className="text-xs sm:text-sm font-bold text-white">{solution}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-24 pb-20 px-4 sm:px-6 lg:px-8 font-sans">

      {/* 1. HERO — full-bleed photo */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-950 text-white p-8 sm:p-14 lg:p-20 border border-slate-800/80 shadow-2xl">
        <SiteImage src={img.hero} eager className="scale-105" />
        {/* readability overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/40 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent pointer-events-none" />
        <div className="absolute top-0 right-0 -mt-20 -mr-20 w-[600px] h-[600px] rounded-full bg-brand-600/20 blur-[140px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-[600px] h-[600px] rounded-full bg-emerald-500/15 blur-[140px] pointer-events-none" />

        <div className="relative z-10 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-8">
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-brand-500/10 border border-brand-500/30 text-brand-300 text-xs font-mono font-bold tracking-wide uppercase backdrop-blur-sm">
              <Zap className="w-4 h-4 text-brand-400 fill-brand-400" />
              <span>Next-Gen African PropTech Ecosystem</span>
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white leading-[1.05]">
              No Scam Agents.<br />
              No Fake Houses.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 via-teal-300 to-emerald-400">
                Just Pure Trust.
              </span>
            </h1>

            <p className="text-slate-200 text-base sm:text-lg leading-relaxed font-normal max-w-2xl">
              AsaMaria Homes is built to revolutionize African real estate. We bridge the gap between house seekers, landlords, land buyers, and builders using government-linked identity verification, transparent escrow systems, and capped commissions.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/alllisting"
                className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-extrabold text-sm transition-all duration-300 shadow-xl shadow-brand-600/40 hover:scale-[1.02] active:scale-[0.98]"
              >
                <Search className="w-4 h-4" />
                <span>Explore Properties</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <a
                href="/#contact"
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-slate-900/70 hover:bg-slate-800 text-slate-200 border border-slate-600 backdrop-blur-sm font-bold text-sm transition-all"
              >
                <PhoneCall className="w-4 h-4 text-brand-400" />
                <span>Contact Support</span>
              </a>
            </div>
          </div>

          {/* Floating verified-listing card with photo */}
          <div className="lg:col-span-5 relative hidden lg:block">
            <div className="rounded-3xl bg-slate-900/90 border border-slate-700 shadow-2xl backdrop-blur-xl overflow-hidden transform rotate-1 hover:rotate-0 transition-transform duration-500">
              <div className="relative h-48 bg-gradient-to-br from-slate-800 to-slate-900">
                <SiteImage src={img.heroCard} eager />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent" />
                <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-mono font-bold uppercase tracking-wider shadow-lg">
                  <BadgeCheck className="w-3.5 h-3.5" /> Verified
                </span>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <p className="text-xs font-mono text-emerald-400 font-bold">Verified Listing #AM-9402</p>
                  <p className="text-sm font-bold text-white">3-Bed Serviced Apartment, Lekki</p>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs font-mono text-slate-400">
                  <div className="p-3 bg-slate-950 rounded-xl">
                    <p className="text-[10px] uppercase text-slate-500">Agent Fee</p>
                    <p className="text-sm font-bold text-brand-400">capped @ 3%</p>
                  </div>
                  <div className="p-3 bg-slate-950 rounded-xl">
                    <p className="text-[10px] uppercase text-slate-500">Escrow Security</p>
                    <p className="text-sm font-bold text-emerald-400">100% Protected</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. STATS — Mobile Carousel / Desktop Grid */}
      <section className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-5 -mt-10 sm:-mt-14 relative z-20 overflow-x-auto snap-x snap-mandatory pb-4 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        {stats.map((stat, idx) => (
          <div
            key={idx}
            className="group flex-none w-[78vw] max-w-[280px] sm:w-auto snap-center relative p-8 bg-white border border-slate-200/90 rounded-3xl shadow-xl hover:shadow-2xl hover:border-brand-300 transition-all duration-300 overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-28 h-28 bg-gradient-to-br from-brand-50 to-emerald-50 rounded-bl-full transition-transform group-hover:scale-125 pointer-events-none" />
            <div className="space-y-3 relative z-10">
              <p className="text-4xl sm:text-5xl font-black font-mono text-slate-900 group-hover:text-brand-600 transition-colors tracking-tight">
                {stat.value}
              </p>
              <p className="text-sm font-extrabold text-slate-800">{stat.label}</p>
              <p className="text-xs text-slate-500 leading-relaxed">{stat.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* 3. OLD WAY VS ASAMARIA FIX — photo backdrop */}
      <section className="relative overflow-hidden bg-slate-950 text-white rounded-3xl p-8 sm:p-14 border border-slate-800 shadow-2xl space-y-10">
        <SiteImage src={SITE_IMAGES.why} />
        <div className="absolute inset-0 bg-slate-950/88 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-br from-rose-950/30 via-transparent to-emerald-950/30 pointer-events-none" />

        <div className="relative z-10 max-w-2xl space-y-3">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-rose-400 bg-rose-500/10 px-3.5 py-1.5 rounded-full border border-rose-500/20">
            Real Estate Transformed
          </span>
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
            Why We Built AsaMaria Homes
          </h2>
          <p className="text-slate-300 text-sm sm:text-base">
            African house-hunters have suffered under toxic real estate practices for too long. Here is how we change the rules forever.
          </p>
        </div>

        <div className="relative z-10 space-y-4">
          <ComparisonRow
            issue="Agents charging 30% to 50% commission fees on top of high rent."
            solution="Regulated, non-negotiable agent commission capped tightly at 2%–5%."
          />
          <ComparisonRow
            issue="Paying rent to fake agents and discovering phantom property listings."
            solution="Mandatory CAC, NIN, or BVN verification for all agents and house owners before listing."
          />
          <ComparisonRow
            issue="Landlords keeping caution deposits arbitrarily without justification."
            solution="20% refundable deposit held in neutral escrow; released after inspection."
          />
          <ComparisonRow
            issue="Home building projects collapsing due to artisan theft or budget inflation."
            solution="Milestone-based project management with vetted artisans at a fixed 10%–15% fee."
          />
        </div>
      </section>

      {/* 4. CORE SERVICES — Mobile Carousel / Desktop Grid */}
      <section className="space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-mono font-bold tracking-wider uppercase text-brand-600 bg-brand-50 px-4 py-1.5 rounded-full border border-brand-200">
            Complete PropTech Ecosystem
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            5 Services, One Unified Platform
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            From short-lets to full-scale land acquisition and custom home builds.
          </p>
        </div>

        <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-6 overflow-x-auto snap-x snap-mandatory pb-4 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
          {coreServices.map((service, idx) => {
            const Icon = service.icon;
            return (
              <div
                key={idx}
                className="group flex-none w-[82vw] max-w-[300px] sm:w-auto snap-center bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 overflow-hidden flex flex-col"
              >
                <div className="relative h-48 overflow-hidden bg-gradient-to-br from-slate-200 to-slate-300">
                  <SiteImage src={service.image} className="transition-transform duration-700 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent" />
                  <span className="absolute top-4 left-4 text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 bg-white/90 backdrop-blur text-slate-700 rounded-md">
                    {service.tag}
                  </span>
                  <div className={`absolute -bottom-6 right-5 w-14 h-14 rounded-2xl bg-gradient-to-br ${service.accent} text-white flex items-center justify-center shadow-xl ring-4 ring-white`}>
                    <Icon className="w-7 h-7" />
                  </div>
                </div>
                <div className="p-7 pt-9 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-brand-600 transition-colors">
                      {service.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {service.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. MISSION & VISION — photo cards */}
      <section className="grid md:grid-cols-2 gap-8">
        <div className="relative overflow-hidden min-h-[360px] p-8 sm:p-12 bg-slate-950 text-white rounded-3xl border border-brand-900/50 shadow-xl flex flex-col justify-end space-y-6">
          <SiteImage src={img.mission} />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-950 via-slate-950/80 to-slate-950/30 pointer-events-none" />
          <div className="relative z-10 space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-brand-500/20 border border-brand-500/40 backdrop-blur flex items-center justify-center text-brand-300">
              <TrendingUp className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold uppercase text-brand-300 tracking-wider">Driven by Trust</span>
              <h2 className="text-2xl sm:text-3xl font-black">Our Mission</h2>
            </div>
            <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
              To bridge the gap between property owners, tenants, and developers through technology, transparency, and trust—making housing accessible, eliminating agent exploitation, and establishing a new standard for responsible real estate management across Africa.
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden min-h-[360px] p-8 sm:p-12 bg-slate-950 text-white rounded-3xl border border-emerald-900/50 shadow-xl flex flex-col justify-end space-y-6">
          <SiteImage src={img.vision} />
          <div className="absolute inset-0 bg-gradient-to-t from-emerald-950 via-slate-950/80 to-slate-950/30 pointer-events-none" />
          <div className="relative z-10 space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 backdrop-blur flex items-center justify-center text-emerald-300">
              <Layers className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold uppercase text-emerald-300 tracking-wider">Pan-African Future</span>
              <h2 className="text-2xl sm:text-3xl font-black">Our Vision</h2>
            </div>
            <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
              To revolutionize Africa's housing ecosystem by building a trusted, government-aligned platform where every individual can rent, purchase, or construct a home safely, seamlessly, and affordably.
            </p>
          </div>
        </div>
      </section>

      {/* 6. FOUNDER'S NOTE */}
      <section className="relative bg-gradient-to-b from-white to-slate-50 rounded-3xl p-8 sm:p-14 lg:p-16 border border-slate-200/80 shadow-sm text-center max-w-4xl mx-auto space-y-8 overflow-hidden">
        <div className="absolute -top-10 -left-6 text-brand-100 pointer-events-none">
          <Quote className="w-48 h-48" strokeWidth={1} />
        </div>

        <blockquote className="relative text-base sm:text-2xl font-medium text-slate-800 leading-relaxed italic max-w-3xl mx-auto">
          "AsaMaria was born from a vision of fairness, innovation, and trust in the African housing market. Our mission is not only to provide homes, but to restore confidence in how people rent, build, and invest."
        </blockquote>

        <div className="relative space-y-1">
          <div className="relative w-20 h-20 rounded-full bg-brand-600 text-white font-black text-xl flex items-center justify-center mx-auto shadow-lg shadow-brand-600/30 ring-4 ring-white overflow-hidden">
            <span>AP</span>
            <SiteImage src={img.founder} />
          </div>
          <h4 className="text-base font-black text-slate-900 pt-3">Adebiyi Philip</h4>
          <p className="text-xs font-mono font-bold text-brand-600">Founder & CEO, AsaMaria Homes</p>
        </div>
      </section>

      {/* 7. CTA — photo backdrop */}
      <section className="relative overflow-hidden rounded-3xl p-8 sm:p-16 text-white text-center space-y-8 shadow-2xl bg-brand-900">
        <SiteImage src={img.cta} />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-700/95 via-brand-800/90 to-brand-950/95 pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto space-y-4">
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Step Into Fair Real Estate Today
          </h2>
          <p className="text-brand-100 text-sm sm:text-base leading-relaxed">
            Whether you want to rent a house without agent extortion, buy verified land, or build your dream project—AsaMaria Homes has you covered.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            to="/alllisting"
            className="px-8 py-4 rounded-2xl bg-white text-brand-800 font-extrabold text-sm hover:bg-brand-50 transition-all shadow-xl hover:scale-[1.02] active:scale-[0.98]"
          >
            Explore Marketplace
          </Link>
          <Link
            to="/signup"
            className="px-8 py-4 rounded-2xl bg-brand-950/80 text-white border border-brand-500/40 font-bold text-sm hover:bg-brand-950 transition-all hover:border-brand-400"
          >
            Sign Up Now
          </Link>
        </div>
      </section>

    </div>
  );
}