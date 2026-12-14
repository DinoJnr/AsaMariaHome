import React, { useState, useEffect } from 'react';
import {
  Building2,
  ShieldCheck,
  Wrench,
  X,
  KeyRound,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  ArrowLeft,
} from 'lucide-react';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';
import { dualPortalLoginApi } from '../../api/dualSignIn.api';

export function AsaMariaDualSignIn({ onClose, onSignInSuccess, defaultPortal = 'OCCUPANT' }) {
  const [activePortal, setActivePortal] = useState(defaultPortal);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setActivePortal(defaultPortal);
    setErrorMessage('');
  }, [defaultPortal]);

  const handleSignIn = async (e) => {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    setErrorMessage('');

    try {
      const response = await dualPortalLoginApi({
        email,
        password,
        portal: activePortal,
      });

      const userPayload = response.user || response.admin || response;

      if (onSignInSuccess) {
        onSignInSuccess({
          ...userPayload,
          portal: activePortal,
        });
      }

      if (onClose) onClose();
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message || 'Authentication failed. Please verify your portal credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  const isOccupant = activePortal === 'OCCUPANT';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 font-sans relative overflow-hidden">
      {/* SUBTLE AMBIENT RADIAL GLOW */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[620px] h-[320px] rounded-full bg-amber-500/10 blur-3xl" />

      <div className="bg-slate-900/95 border border-slate-800 rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl relative z-10 backdrop-blur-xl">
        {/* TOP BAR WITH BACK / CLOSE */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-slate-950/90 border-b border-slate-800/80">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-400 hover:text-amber-400 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Suite Overview
          </button>

          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Lock className="w-3 h-3" />
            {isOccupant ? 'Property Care Gateway' : 'Financial Console Gateway'}
          </span>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Sign In"
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-all cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* DUAL PORTAL TOGGLE TABS */}
        <div className="grid grid-cols-2 bg-slate-950 border-b border-slate-800">
          <button
            type="button"
            onClick={() => {
              setActivePortal('OCCUPANT');
              setErrorMessage('');
            }}
            className={`py-4 px-5 text-xs font-bold font-mono flex items-center justify-center gap-2 transition-all cursor-pointer ${
              isOccupant
                ? 'bg-amber-500/15 text-amber-400 border-b-2 border-amber-500'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            <Wrench className="w-4 h-4 shrink-0" />
            <span>Property Care Portal</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActivePortal('PARTNER');
              setErrorMessage('');
            }}
            className={`py-4 px-5 text-xs font-bold font-mono flex items-center justify-center gap-2 transition-all cursor-pointer ${
              !isOccupant
                ? 'bg-amber-500/15 text-amber-400 border-b-2 border-amber-500'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>Financial & Settlement Ledger</span>
          </button>
        </div>

        {/* SIGN IN BODY */}
        <div className="p-8 sm:p-10 space-y-6">
          <div className="text-center space-y-2.5">
            <div className="w-14 h-14 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center mx-auto shadow-inner">
              <AsaMariaLogo className="w-10 h-10" />
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              {isOccupant
                ? 'Property Care & Dispatch Sign In'
                : 'Financial & Settlement Console'}
            </h2>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              {isOccupant
                ? 'Manage maintenance requests, service agent dispatches, caution fee deductions, and occupant inquiries.'
                : 'Manage escrow disbursements, 10% partner settlements, caution refunds, and payout approvals.'}
            </p>
          </div>

          {errorMessage && (
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-xl text-xs font-semibold flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSignIn} className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="block font-mono text-slate-300 font-semibold">
                {isOccupant ? 'Property Care Administrator Email' : 'Financial Console Email'} *
              </label>
              <input
                type="email"
                required
                placeholder={isOccupant ? 'propertycare@asamaria.com' : 'finance@asamaria.com'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3.5 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-colors font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-mono text-slate-300 font-semibold">
                Portal Access Password *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-4 pr-11 py-3.5 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-colors font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-1">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" /> 256-Bit Escrow Encryption Active
              </span>
              <a href="#reset" className="hover:text-amber-400 transition-colors">
                Forgot Password?
              </a>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs transition-all shadow-lg shadow-amber-500/15 flex items-center justify-center gap-2 mt-4 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {isOccupant ? 'Sign In to Property Care' : 'Sign In to Financial Console'}
                  </span>
                </>
              )}
            </button>
          </form>

          <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800/80 text-[11px] font-mono text-slate-400 text-center">
            Portal access is provisioned & verified by AsaMaria SuperBase Administrators.
          </div>
        </div>
      </div>
    </div>
  );
}