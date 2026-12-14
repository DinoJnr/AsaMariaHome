import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Lock, Building, Layers, Wallet, CheckCircle2 } from 'lucide-react';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';

export function AsaMariaAdminBuildHomeLanding() {
  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-6 sm:p-12 relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />

      {/* HEADER */}
      <header className="flex justify-between items-center max-w-7xl mx-auto w-full z-10">
        <div className="flex items-center gap-3">
          <AsaMariaLogo className="w-10 h-10" />
          <div>
            <span className="text-base font-black tracking-widest text-white block leading-tight">ASAMARIA</span>
            <span className="text-[11px] font-mono text-amber-400 font-bold uppercase tracking-tight">
              Construction Consulting Firm
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/auth"
            className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 shadow-lg shadow-amber-500/20 transition-all flex items-center gap-2"
          >
            Staff Console <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* HERO SECTION */}
      <main className="max-w-4xl mx-auto text-center space-y-8 my-auto py-12 z-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-amber-400 text-xs font-mono">
          <Lock className="w-3.5 h-3.5" /> Restricted Escrow & Operations Console
        </div>

        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-tight">
          AsaMaria Construction Consulting <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-200 to-amber-500">
            Engineered Execution & Partner Ledgers
          </span>
        </h1>

        <p className="text-slate-400 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
          Oversee high-tier client construction requests, generate Basic, Medium, and Luxury multi-scope BOQ quotes, and manage partner milestone settlement ledgers with zero manual overhead.
        </p>

        {/* THREE CORE PILLARS */}
        <div className="grid sm:grid-cols-3 gap-4 max-w-3xl mx-auto pt-4 text-left">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-2">
            <Building className="w-5 h-5 text-amber-400" />
            <h4 className="text-xs font-bold text-white">Full-Turnkey Intake</h4>
            <p className="text-[11px] text-slate-400 leading-normal">
              Route client land and structural specs directly to vetted civil engineering firms.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-2">
            <Layers className="w-5 h-5 text-amber-400" />
            <h4 className="text-xs font-bold text-white">3-Tiered Quotations</h4>
            <p className="text-[11px] text-slate-400 leading-normal">
              Basic Shell, Medium Living, and Executive Luxury exterior & interior tiers with 12.5% markup.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-2">
            <Wallet className="w-5 h-5 text-amber-400" />
            <h4 className="text-xs font-bold text-white">Settlement Ledgers</h4>
            <p className="text-[11px] text-slate-400 leading-normal">
              Escrow-backed partner wallets with milestone verification and wire settlement authorization.
            </p>
          </div>
        </div>

        {/* LOGIN CTA CARD */}
        <div className="pt-6 max-w-md mx-auto">
          <Link
            to="/auth"
            className="block p-6 rounded-3xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/50 transition-all group space-y-4 shadow-2xl text-center"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white group-hover:text-amber-400 transition-colors">
                Access Operations Portal
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Enter authorized credentials to process structural briefs, inspect budgets, and authorize partner disbursements.
              </p>
            </div>
            <div className="pt-2 inline-flex items-center justify-center gap-2 text-xs font-bold text-amber-400 w-full">
              <span>Sign In to Console</span> <ArrowRight className="w-4 h-4" />
            </div>
          </Link>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="text-center text-xs font-mono text-slate-600 z-10">
        © 2026 AsaMaria Construction Consulting Firm. All Rights Reserved. Internal Personnel Only.
      </footer>
    </div>
  );
}