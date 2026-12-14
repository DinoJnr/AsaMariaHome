import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Lock } from 'lucide-react';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';

export function AsaMariaAdminBuildHomeLanding() {
  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col justify-between p-6 sm:p-12 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* HEADER */}
      <header className="flex justify-between items-center max-w-7xl mx-auto w-full z-10">
        <div className="flex items-center gap-3">
          <AsaMariaLogo className="w-10 h-10" />
          <div>
            <span className="text-sm font-extrabold tracking-wider text-white">ASAMARIA</span>
            <span className="block text-[10px] font-mono text-brand-400 font-bold uppercase">BuildHome Admin Portal</span>
          </div>
        </div>

        <Link
          to="/auth"
          className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-semibold hover:bg-brand-500 shadow-md shadow-brand-600/20 transition-all"
        >
          Staff Sign In
        </Link>
      </header>

      {/* HERO SECTION */}
      <main className="max-w-3xl mx-auto text-center space-y-6 my-auto py-12 z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-brand-400 text-xs font-mono">
          <Lock className="w-3.5 h-3.5" /> Restricted Staff Console
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
          AsaMaria BuildHome <br />
          <span className="text-brand-500">Consulting & Operations Admin</span>
        </h1>

        <p className="text-sm sm:text-base text-slate-400 max-w-xl mx-auto leading-relaxed">
          Manage client booking requests, review transaction receipts, route briefs to partner civil engineers, and process BOQ quotation dispatches.
        </p>

        {/* LOGIN ACTION CARD */}
        <div className="pt-6 max-w-md mx-auto">
          <Link 
            to="/auth"
            className="block p-6 rounded-3xl bg-slate-800/80 border border-slate-700 hover:border-brand-500 transition-all group space-y-4 shadow-xl text-left sm:text-center"
          >
            <div className="w-12 h-12 rounded-2xl bg-brand-600/20 border border-brand-500/30 flex items-center justify-center text-brand-400 mx-auto group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white group-hover:text-brand-400 transition-colors">Access Staff Portal</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Enter your authorized credentials to view active construction stages, metrics, and incoming tickets.
              </p>
            </div>
            <div className="pt-2 inline-flex items-center justify-center gap-1.5 text-xs font-bold text-brand-400 w-full">
              <span>Sign In to Admin Portal</span> <ArrowRight className="w-4 h-4" />
            </div>
          </Link>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="text-center text-xs font-mono text-slate-500 z-10">
        © 2026 AsaMaria BuildHome Admin Operations. Authorized Internal Personnel Only.
      </footer>
    </div>
  );
}