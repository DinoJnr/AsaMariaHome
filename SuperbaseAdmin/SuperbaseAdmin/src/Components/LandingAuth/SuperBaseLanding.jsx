import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Lock, ArrowRight, Server, Key } from 'lucide-react';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';

export default function SuperBaseLanding() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      
      {/* TOP BAR */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AsaMariaLogo size="small" />
            <span className="font-mono font-bold tracking-tight text-white border-l border-slate-800 pl-3 text-xs">
              SuperBase<span className="text-amber-500">.Admin</span>
            </span>
          </div>

          <Link
            to="/superbase/login"
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono text-xs font-bold transition-all shadow-lg shadow-amber-500/10 flex items-center gap-2"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Secure Admin Sign In</span>
          </Link>
        </div>
      </header>

      {/* LANDING CONTENT */}
      <main className="flex-1 flex flex-col justify-center items-center max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        
        {/* SECURITY BANNER */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 font-mono text-xs font-bold mb-6">
          <ShieldAlert className="w-4 h-4" />
          <span>RESTRICTED ACCESS • IT SYSTEM GOVERNANCE</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight leading-tight max-w-3xl">
          Super Base Master Operations Engine
        </h1>

        <p className="text-slate-400 text-sm sm:text-base max-w-xl mt-4 leading-relaxed font-mono">
          Internal system console for platform financial volume oversight, payout ledger auditing, global entity directory access, and account operational status controls.
        </p>

        {/* IT RESTRICTION NOTICE BOX */}
        <div className="mt-8 p-4 bg-slate-900/80 border border-slate-800 rounded-2xl max-w-md w-full text-left font-mono text-xs text-slate-400 space-y-2">
          <div className="flex items-center gap-2 text-amber-400 font-bold">
            <Server className="w-4 h-4" />
            <span>Authorized Personnel Only</span>
          </div>
          <p className="text-[11px] leading-relaxed">
            Only designated Super Global Administrators with pre-configured IT credentials can access this console. Unauthorized access attempts are logged and monitored.
          </p>
        </div>

        {/* SINGLE ACTION BUTTON TO LOGIN */}
        <div className="mt-8 font-mono text-xs">
          <Link
            to="/superbase/login"
            className="px-8 py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-2 transition-all shadow-xl shadow-amber-500/20 text-sm"
          >
            <Key className="w-4 h-4" />
            <span>Authenticate & Access Console</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

      </main>

      <footer className="border-t border-slate-800/80 py-6 text-center text-xs font-mono text-slate-600">
        AsaMaria Internal System • Protected by Infrastructure Security Controls
      </footer>

    </div>
  );
}