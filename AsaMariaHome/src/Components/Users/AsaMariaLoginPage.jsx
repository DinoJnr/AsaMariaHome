import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Key,
  User,
  Building,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthImagePanel } from '../PropertyTypeViewDetails/Authimagepanel';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';
import { loginUserApi, loginAgentApi } from '../../api/auth.api';

const inputClass =
  'w-full pl-10 pr-4 py-2.5 bg-slate-900/70 text-xs text-white placeholder-slate-500 border border-slate-800 rounded-xl focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all';

export function AsaMariaLoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  // 'USER' (Buyer/Tenant) or 'AGENT' (Agent/Developer)
  const [role, setRole] = useState('USER');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');

    try {
      let response;
      if (role === 'AGENT') {
        response = await loginAgentApi({
          email: formData.email,
          password: formData.password,
        });
      } else {
        response = await loginUserApi({
          email: formData.email,
          password: formData.password,
        });
      }

      // Extract token
      const token =
        response?.token ||
        response?.data?.token ||
        response?.data?.accessToken;

      if (!token) {
        throw new Error('Authentication token not returned by server.');
      }

      // Extract raw account
      const rawAccount =
        response?.agent ||
        response?.user ||
        response?.data?.agent ||
        response?.data?.user ||
        {};

      // Standardize _id and role across backend responses
      const account = {
        ...rawAccount,
        _id: rawAccount._id || rawAccount.id,
        role: rawAccount.role || (role === 'AGENT' ? 'AGENT' : 'USER'),
      };

      // Store token and user account into localStorage
      localStorage.setItem('asamariahome_token', token);
      localStorage.setItem('token', token); // Secondary fallback
      localStorage.setItem('user', JSON.stringify(account));

      // Update Auth Context state
      if (login) {
        login(account, token);
      }

      // Redirect based on role
      if (role === 'AGENT') {
        navigate('/agent/dashboard');
      } else {
        navigate('/');
      }
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          'Login failed. Please check your credentials.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-slate-950 font-sans">
      {/* FULL-SCREEN PHOTO BACKGROUND (changes with the selected portal) */}
      <AuthImagePanel role={role} />

      {/* FORM PANEL */}
      <main className="relative z-10 flex flex-col min-h-screen px-4 sm:px-8 py-5">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/70 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10 backdrop-blur-md text-xs font-semibold transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to home</span>
          </Link>
        </div>

        <div className="flex-1 flex items-center">
          <div className="w-full max-w-sm mx-auto lg:ml-auto lg:mr-10 xl:mr-24 my-6 bg-slate-950/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-2xl shadow-black/50">
            <AsaMariaLogo className="h-8 w-auto mb-4" />
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Welcome back
            </h1>
            <p className="text-xs text-slate-400 mt-1 mb-5">
              Choose your portal, then sign in.
            </p>

            {/* ROLE SWITCH */}
            <div
              role="tablist"
              aria-label="Account type"
              className="p-1 bg-slate-900 rounded-2xl grid grid-cols-2 gap-1 border border-slate-800 mb-5"
            >
              {[
                { key: 'USER', label: 'Buyer / Tenant', Icon: User },
                { key: 'AGENT', label: 'Agent / Developer', Icon: Building },
              ].map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={role === key}
                  onClick={() => setRole(key)}
                  className={`py-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                    role === key
                      ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs text-center font-medium"
              >
                {errorMessage}
              </div>
            )}

            {!requiresTwoFactor ? (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label htmlFor="email" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      id="email"
                      type="email"
                      name="email"
                      required
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="name@example.com"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="password" className="block text-xs font-medium text-slate-300">
                      Password
                    </label>
                    <Link
                      to={`/forgot-password?role=${role}`}
                      className="text-xs font-medium text-brand-400 hover:text-brand-300 transition-colors"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      required
                      autoComplete="current-password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="••••••••••••"
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-2.5 text-slate-500 hover:text-slate-300 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    checked={formData.rememberMe}
                    onChange={handleChange}
                    className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-brand-600 focus:ring-brand-500 focus:ring-offset-slate-950"
                  />
                  <span className="text-xs text-slate-400">Keep me signed in</span>
                </label>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 px-4 bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white font-semibold text-xs rounded-xl shadow-lg shadow-brand-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
                >
                  {isLoading ? (
                    <span>Signing in...</span>
                  ) : (
                    <>
                      <span>Sign in as {role === 'AGENT' ? 'agent' : 'buyer'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="p-3 bg-brand-500/10 border border-brand-500/20 rounded-2xl flex items-center gap-3">
                  <Key className="w-5 h-5 text-brand-400 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-white">2FA security code</p>
                    <p className="text-[11px] text-slate-400">Enter the code from your authenticator app.</p>
                  </div>
                </div>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value)}
                  placeholder="000000"
                  className="w-full text-center tracking-widest font-mono text-lg py-2.5 bg-slate-900/70 text-white border border-slate-800 rounded-xl focus:border-brand-500 focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={isLoading || twoFactorCode.length !== 6}
                  className="w-full py-3 px-4 bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs rounded-xl transition-all disabled:opacity-50"
                >
                  {isLoading ? 'Verifying...' : 'Verify and continue'}
                </button>
              </form>
            )}

            <p className="text-xs text-slate-400 mt-6 pt-5 border-t border-slate-800/80 text-center">
              Don't have an account?{' '}
              <Link to="/signup" className="font-semibold text-brand-400 hover:text-brand-300 transition-colors">
                Create an account
              </Link>
            </p>

            <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>256-bit encrypted, escrow protected</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}