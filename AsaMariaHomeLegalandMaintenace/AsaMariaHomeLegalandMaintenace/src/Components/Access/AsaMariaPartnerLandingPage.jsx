import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Scale, 
  Wrench, 
  ShieldCheck, 
  ArrowRight, 
  CheckCircle2, 
  FileText, 
  Briefcase, 
  Zap, 
  Building2, 
  Clock, 
  ChevronRight 
} from 'lucide-react';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';

export function AsaMariaPartnerLandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-white">
      
      {/* NAVIGATION BAR */}
      <nav className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <AsaMariaLogo className="h-9 w-auto" />
            <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
              Partner Network
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              to="/partner/login"
              className="text-xs font-semibold text-slate-300 hover:text-white transition-colors px-3 py-2"
            >
              Partner Sign In
            </Link>
            <Link
              to="/partner/register"
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-semibold text-xs transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-2"
            >
              <span>Join Partner Panel</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative pt-20 pb-16 px-6 overflow-hidden">
        {/* Decorative Background Glows */}
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-slate-400 text-xs font-mono mb-6">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Verified Professional Ecosystem</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Empowering Legal Minds & Skilled Field Specialists
          </h1>
          <p className="mt-4 text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
            One unified terminal for legal counsel handling real estate conveyance, deed verification, and escrow sign-offs, alongside field engineers managing property maintenance and inspections.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/partner/register"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-xs transition-all shadow-xl shadow-emerald-600/25 flex items-center justify-center gap-2"
            >
              <span>Apply for Accreditation</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/partner/login"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 text-xs font-semibold transition-all flex items-center justify-center"
            >
              Access Partner Portal
            </Link>
          </div>
        </div>
      </section>

      {/* DUAL PORTAL CARDS */}
      <section className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* LEGAL CARD */}
          <div className="bg-slate-900/60 border border-slate-800 hover:border-emerald-500/40 rounded-3xl p-8 transition-all relative overflow-hidden group">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-6">
              <Scale className="w-6 h-6" />
            </div>

            <h3 className="text-xl font-bold text-white mb-2">Legal Counsel Portal</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              Designed for accredited barristers, solicitors, and legal firms processing title searches, drafting sales agreements, and executing digital escrow protocols.
            </p>

            <ul className="space-y-3 mb-8">
              {[
                'Automated Conveyancing & Deed Generation',
                'Title Search & Registry Verification Pipeline',
                'Direct Escrow Release Approval Sign-offs',
                'Client Brief Management Console',
              ].map((item, idx) => (
                <li key={idx} className="flex items-center gap-2.5 text-xs text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <Link
              to="/partner/register"
              className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400 hover:text-emerald-300 group-hover:translate-x-1 transition-all"
            >
              <span>Register as Legal Partner</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {/* WORKFORCE CARD */}
          <div className="bg-slate-900/60 border border-slate-800 hover:border-teal-500/40 rounded-3xl p-8 transition-all relative overflow-hidden group">
            <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 mb-6">
              <Wrench className="w-6 h-6" />
            </div>

            <h3 className="text-xl font-bold text-white mb-2">Workforce & Service Ops</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              Built for certified artisans, technicians, and maintenance contractors handling facility maintenance, structural audits, and repair dispatches.
            </p>

            <ul className="space-y-3 mb-8">
              {[
                'Real-time Work Order & Maintenance Dispatch',
                'Digital Work Proof & Completion Sign-off',
                'Milestone-based Automatic Escrow Payouts',
                'Property Inspection & Facility Reporting',
              ].map((item, idx) => (
                <li key={idx} className="flex items-center gap-2.5 text-xs text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <Link
              to="/partner/register"
              className="inline-flex items-center gap-2 text-xs font-bold text-teal-400 hover:text-teal-300 group-hover:translate-x-1 transition-all"
            >
              <span>Register as Service Specialist</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

        </div>
      </section>

      {/* PLATFORM FEATURES GRID */}
      <section className="max-w-6xl mx-auto px-6 py-12 border-t border-slate-800/80">
        <div className="text-center mb-12">
          <h2 className="text-2xl font-bold text-white">Built for Operational Integrity</h2>
          <p className="text-xs text-slate-400 mt-1">Streamlining real estate legalities and physical maintenance</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800/80">
            <FileText className="w-6 h-6 text-emerald-400 mb-3" />
            <h4 className="text-sm font-bold text-white mb-1">Standardized Contracts</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Auto-generate legal contracts tailored to Nigerian property laws with instant digital signing capability.
            </p>
          </div>

          <div className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800/80">
            <Zap className="w-6 h-6 text-amber-400 mb-3" />
            <h4 className="text-sm font-bold text-white mb-1">Guaranteed Escrow Payouts</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Funds are held securely in escrow and released automatically upon verified task or contract completion.
            </p>
          </div>

          <div className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800/80">
            <Building2 className="w-6 h-6 text-teal-400 mb-3" />
            <h4 className="text-sm font-bold text-white mb-1">Estate Infrastructure Integration</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Direct access to estate management systems for seamless physical access and site inspections.
            </p>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-800/80 py-8 px-6 bg-slate-950">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <AsaMariaLogo className="h-6 w-auto" />
            <span>&copy; 2026 AsaMaria Real Estate Ecosystem. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/terms" className="hover:text-slate-300 transition-colors">Terms of Partner Service</Link>
            <Link to="/privacy" className="hover:text-slate-300 transition-colors">Privacy Policy</Link>
          </div>
        </div>
      </footer>

    </div>
  );
}