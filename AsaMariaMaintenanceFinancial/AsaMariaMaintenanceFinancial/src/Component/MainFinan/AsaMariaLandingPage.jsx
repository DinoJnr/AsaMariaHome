import React from 'react';
import {
  Wrench,
  ShieldCheck,
  ArrowRight,
  Lock,
  FileText,
  ChevronRight,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';

export function AsaMariaLandingPage({ onOpenSignIn }) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-amber-500 selection:text-slate-950">
      {/* NAVBAR */}
      <header className="h-20 bg-slate-900/80 border-b border-slate-800/80 backdrop-blur-md sticky top-0 z-50 px-6 sm:px-12 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AsaMariaLogo className="w-10 h-10" />
          <div>
            <span className="text-base font-black tracking-widest text-white uppercase block leading-none">
              ASAMARIA
            </span>
            <span className="text-[10px] font-mono text-amber-400 font-semibold tracking-tight uppercase">
              Financial & Property Care Suite
            </span>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-8 text-xs font-mono text-slate-400">
          <a href="#services" className="hover:text-amber-400 transition-colors">Property Care</a>
          <a href="#financials" className="hover:text-amber-400 transition-colors">Financial Ledger</a>
          <a href="#escrow" className="hover:text-amber-400 transition-colors">Caution Escrow</a>
          <a href="#consulting" className="hover:text-amber-400 transition-colors">Firm Settlements</a>
        </nav>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onOpenSignIn && onOpenSignIn('OCCUPANT')}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shadow-lg shadow-amber-500/10 flex items-center gap-2 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" /> Portal Sign In
          </button>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative pt-20 pb-28 px-6 sm:px-12 max-w-7xl mx-auto text-center space-y-8">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900 border border-slate-800 text-xs font-mono text-amber-400">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>Unified Financial Disbursal & Maintenance Ecosystem</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-tight max-w-4xl mx-auto">
          Centralized Escrow, Property Care & Settlement Infrastructure.
        </h1>

        <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
          AsaMaria provides unified financial issuing for caution fees, property maintenance dispatches, consulting firm milestone payouts, and automated balance requests.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <button
            type="button"
            onClick={() => onOpenSignIn && onOpenSignIn('OCCUPANT')}
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shadow-xl shadow-amber-500/10 flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Property Care Portal</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenSignIn && onOpenSignIn('PARTNER')}
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs border border-slate-800 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Financial & Settlement Ledger</span>
            <ChevronRight className="w-4 h-4 text-amber-400" />
          </button>
        </div>

        {/* HERO STATS OVERLAY */}
        <div className="pt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <div id="escrow" className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 text-left space-y-2">
            <span className="text-xs font-mono text-slate-500">Caution Escrow Protection</span>
            <p className="text-2xl font-bold text-white font-mono">100% Secured</p>
            <p className="text-[11px] text-slate-400">Service deductions issued directly against verified deposits.</p>
          </div>
          <div id="consulting" className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 text-left space-y-2">
            <span className="text-xs font-mono text-slate-500">Milestone Fee Split</span>
            <p className="text-2xl font-bold text-amber-400 font-mono">10% / 2.5% Cut</p>
            <p className="text-[11px] text-slate-400">Calculated strictly on actual released client funding.</p>
          </div>
          <div id="financials" className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 text-left space-y-2">
            <span className="text-xs font-mono text-slate-500">Property Dispatch Unit</span>
            <p className="text-2xl font-bold text-emerald-400 font-mono">Agent Direct</p>
            <p className="text-[11px] text-slate-400">Automated maintenance logs with marketer communication.</p>
          </div>
        </div>
      </section>

      {/* CORE SERVICES GRID */}
      <section id="services" className="py-20 bg-slate-900/40 border-y border-slate-800/80 px-6 sm:px-12">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <span className="text-xs font-mono text-amber-400 uppercase font-bold tracking-widest">Four Pillars of AsaMaria</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Complete Property & Financial Issue Console</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Wrench className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Property Care & Repairs</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Log maintenance requests for rented properties or halls. Dispatch verified cleaners, plumbers, and field technicians.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Caution Fee Escrow</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Transparent service fee deductions issued against tenant caution deposits with full audit logging and balance refunds.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
                <Wallet className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Partner Settlement Ledger</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Issue 10% consulting fees and direct construction milestone tranches based strictly on client deposits.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Balance Request Console</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Centralized financial issuing desk for all service payments, balance inquiries, and direct bank payout requests.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-8 border-t border-slate-800/80 px-6 sm:px-12 text-center text-xs text-slate-500 font-mono">
        <p>© 2026 AsaMaria Enterprise Financial & Property Suite. All rights reserved.</p>
      </footer>
    </div>
  );
}