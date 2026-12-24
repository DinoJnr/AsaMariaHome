import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Mail,
  KeyRound,
  Lock,
  ArrowLeft,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  RotateCw,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';
import OtpInput from './OtpInput';
import {
  requestForgotPasswordOtpApi,
  verifyForgotPasswordOtpApi,
  resetPasswordWithOtpApi,
} from '../../api/forgotPasswordApi/forgotPassword.api';

const inputClass =
  'w-full pl-10 pr-4 py-2.5 bg-slate-900/70 text-xs text-white placeholder-slate-500 border border-slate-800 rounded-xl focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all';

const ROLE_META = {
  USER: { label: 'Buyer / Tenant', loginPath: '/login' },
  AGENT: { label: 'Agent / Developer', loginPath: '/login' },
  LEGAL: { label: 'Legal Panel', loginPath: '/partner/login' },
  SERVICE: { label: 'Field Ops Panel', loginPath: '/partner/login' },
  WORKFORCE: { label: 'Field Ops Panel', loginPath: '/partner/login' },
  CONSTRUCTION: { label: 'Construction Partner', loginPath: '/auth' },
  CONSTRUCTION_PARTNER: { label: 'Construction Partner', loginPath: '/auth' },
};

/**
 * Reusable 3-step Forgot Password flow for all AsaMaria portals:
 * Agent | User | Legal | Fieldwork | Construction Firm
 */
export default function ForgotPasswordFlow({
  role: roleProp,
  roleLabel: roleLabelProp,
  background = null,
  onBackToLogin,
}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const rawRole = (roleProp || searchParams.get('role') || 'USER').toUpperCase();
  const activeRole = rawRole === 'WORKFORCE' ? 'SERVICE' : rawRole === 'CONSTRUCTION_PARTNER' ? 'CONSTRUCTION' : rawRole;
  const meta = ROLE_META[activeRole] || { label: 'Account', loginPath: '/login' };
  const roleLabel = roleLabelProp || meta.label;

  const goBackToLogin = () => {
    if (onBackToLogin) {
      onBackToLogin();
    } else {
      navigate(meta.loginPath);
    }
  };

  // steps: 1 = Email, 2 = Verify OTP, 3 = New Password, 4 = Success
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSendOtp = async (e) => {
    e?.preventDefault();
    setError('');
    setNotice('');
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Enter a valid registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await requestForgotPasswordOtpApi({ email: trimmed, role: activeRole });
      setEmail(trimmed);
      setOtp('');
      setStep(2);
      setCooldown(60);
      setNotice(res?.message || `We sent a 6-digit code to ${trimmed}.`);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Could not send OTP. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || loading) return;
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await requestForgotPasswordOtpApi({ email, role: activeRole });
      setOtp('');
      setCooldown(60);
      setNotice(res?.message || 'A new 6-digit code has been sent to your email.');
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to resend code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (otp.length !== 6) {
      setError('Enter the full 6-digit code from your email.');
      return;
    }

    setLoading(true);
    try {
      const res = await verifyForgotPasswordOtpApi({ email, role: activeRole, otp });
      if (res?.resetToken) setResetToken(res.resetToken);
      setStep(3);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Invalid or expired code.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await resetPasswordWithOtpApi({
        email,
        role: activeRole,
        resetToken,
        newPassword,
      });
      setStep(4);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  const stepsMeta = [
    { id: 1, label: 'Email' },
    { id: 2, label: 'Verify' },
    { id: 3, label: 'Reset' },
  ];

  const passwordValid = newPassword.length >= 8;
  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-slate-950 font-sans text-slate-100 antialiased">
      {/* Optional full-screen background photo (e.g. <AuthImagePanel role={activeRole} />) */}
      {background ? (
        background
      ) : (
        <div className="pointer-events-none fixed inset-0">
          <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand-600/15 blur-[120px]" />
          <div className="absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-amber-500/10 blur-[120px]" />
        </div>
      )}

      <main className="relative z-10 flex min-h-screen flex-col px-4 py-5 sm:px-8">
        <div>
          <button
            type="button"
            onClick={goBackToLogin}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/70 px-3.5 py-2 text-xs font-semibold text-slate-300 backdrop-blur-md transition-all hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to sign in</span>
          </button>
        </div>

        <div className="flex flex-1 items-center">
          <div
            className={`my-6 w-full max-w-sm rounded-3xl border border-white/10 bg-slate-950/80 p-6 shadow-2xl shadow-black/50 backdrop-blur-xl ${
              background ? 'mx-auto lg:ml-auto lg:mr-10 xl:mr-24' : 'mx-auto'
            }`}
          >
            {/* Actual AsaMaria Logo */}
            <div className="mb-4 flex items-center justify-between">
              <AsaMariaLogo className="h-8 w-auto" />
              <span className="rounded-full border border-white/10 bg-slate-900/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                {roleLabel}
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white">
              {step === 1 && 'Reset password'}
              {step === 2 && 'Check your email'}
              {step === 3 && 'Create new password'}
              {step === 4 && 'Password updated'}
            </h1>
            <p className="mb-5 mt-1 text-xs text-slate-400">
              {step === 1 && 'Enter your registered email to receive a 6-digit OTP.'}
              {step === 2 && `Enter the 6-digit code we sent to ${email}.`}
              {step === 3 && 'Choose a strong password for your account.'}
              {step === 4 && 'Your password has been changed successfully.'}
            </p>

            {/* Step Indicator */}
            {step < 4 && (
              <div className="mb-5 flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-1.5">
                {stepsMeta.map((s) => {
                  const done = step > s.id;
                  const active = step === s.id;
                  return (
                    <div
                      key={s.id}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-semibold transition-all ${
                        active
                          ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md'
                          : done
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {done ? <Check className="h-3 w-3" /> : <span>{s.id}.</span>}
                      <span>{s.label}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Alerts */}
            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs font-medium text-rose-400"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {notice && !error && step === 2 && (
              <div className="mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-400">
                {notice}
              </div>
            )}

            {/* STEP 1: EMAIL */}
            {step === 1 && (
              <form onSubmit={handleSendOtp} className="space-y-3">
                <div>
                  <label htmlFor="fp-email" className="mb-1.5 block text-xs font-medium text-slate-300">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                    <input
                      id="fp-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className={inputClass}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-3 text-xs font-semibold text-white shadow-lg shadow-brand-600/25 transition-all hover:from-brand-500 hover:to-brand-400 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Sending OTP...</span>
                    </>
                  ) : (
                    <>
                      <span>Send verification code</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* STEP 2: OTP */}
            {step === 2 && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label className="mb-2 block text-xs font-medium text-slate-300">
                    6-digit verification code
                  </label>
                  <OtpInput value={otp} onChange={setOtp} length={6} disabled={loading} />
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-3 text-xs font-semibold text-white shadow-lg shadow-brand-600/25 transition-all hover:from-brand-500 hover:to-brand-400 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4" />
                      <span>Verify code</span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setError('');
                      setNotice('');
                    }}
                    className="font-medium text-slate-400 transition-colors hover:text-white cursor-pointer"
                  >
                    Change email
                  </button>

                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={cooldown > 0 || loading}
                    className="inline-flex items-center gap-1.5 font-medium text-brand-400 transition-colors hover:text-brand-300 disabled:text-slate-500 cursor-pointer"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: NEW PASSWORD */}
            {step === 3 && (
              <form onSubmit={handleReset} className="space-y-3">
                <div>
                  <label htmlFor="fp-new-pass" className="mb-1.5 block text-xs font-medium text-slate-300">
                    New password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                    <input
                      id="fp-new-pass"
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => !s)}
                      className="absolute right-3.5 top-2.5 text-slate-500 transition-colors hover:text-slate-300 cursor-pointer"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                    >
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="fp-confirm-pass" className="mb-1.5 block text-xs font-medium text-slate-300">
                    Confirm new password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                    <input
                      id="fp-confirm-pass"
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-0.5 text-[11px]">
                  <span className={passwordValid ? 'text-emerald-400' : 'text-slate-500'}>
                    • 8+ characters
                  </span>
                  <span className={passwordsMatch ? 'text-emerald-400' : 'text-slate-500'}>
                    • Passwords match
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-3 text-xs font-semibold text-white shadow-lg shadow-brand-600/25 transition-all hover:from-brand-500 hover:to-brand-400 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Updating password...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Reset password</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {/* STEP 4: SUCCESS */}
            {step === 4 && (
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <button
                  type="button"
                  onClick={goBackToLogin}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-3 text-xs font-semibold text-white shadow-lg shadow-brand-600/25 transition-all hover:from-brand-500 hover:to-brand-400 cursor-pointer"
                >
                  <span>Back to sign in</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="mt-6 flex items-center justify-center gap-1.5 border-t border-slate-800/80 pt-4 text-[11px] text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>256-bit encrypted, escrow protected</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}