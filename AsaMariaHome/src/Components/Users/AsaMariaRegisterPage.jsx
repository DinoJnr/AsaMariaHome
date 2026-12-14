import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  Phone,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Building,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthImagePanel } from '../PropertyTypeViewDetails/Authimagepanel';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';
import { registerUserApi, registerAgentApi } from '../../api/auth.api';

const inputClass =
  'w-full pl-10 pr-4 py-2.5 bg-slate-900/70 text-xs text-white placeholder-slate-500 border border-slate-800 rounded-xl focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all';

export function AsaMariaRegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [role, setRole] = useState('USER');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const getPasswordStrength = (pass) => {
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return score;
  };

  const strength = getPasswordStrength(formData.password);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.acceptTerms) return;

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-check.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    // Remove confirmPassword prior to sending payload to server
    const { confirmPassword, ...payload } = formData;

    try {
      let response;
      if (role === 'AGENT') {
        // POST /agentauth/register
        response = await registerAgentApi(payload);
      } else {
        // POST /userauth/register
        response = await registerUserApi(payload);
      }

      if (response.token) {
        localStorage.setItem('token', response.token);
      }

      if (login) {
        login(response.user || response.agent, response.token);
      }

      if (role === 'AGENT') {
        navigate('/agent/dashboard');
      } else {
        navigate('/');
      }
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || 'Registration failed. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuthRegister = (provider) => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      if (login) {
        login({ email: `user@${provider.toLowerCase()}.com`, name: `${provider} User`, role: role });
      }

      if (role === 'AGENT') {
        navigate('/agent/dashboard');
      } else {
        navigate('/');
      }
    }, 1000);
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
              Create your account
            </h1>
            <p className="text-xs text-slate-400 mt-1 mb-5">
              Join Nigeria's premier real estate ecosystem.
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

            {/* OAUTH */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <button
                type="button"
                onClick={() => handleOAuthRegister('Google')}
                className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900/70 hover:bg-slate-800 text-slate-200 border border-slate-800 text-xs font-semibold transition-all hover:border-slate-600"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
                <span>Google</span>
              </button>

              <button
                type="button"
                onClick={() => handleOAuthRegister('Apple')}
                className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900/70 hover:bg-slate-800 text-slate-200 border border-slate-800 text-xs font-semibold transition-all hover:border-slate-600"
              >
                <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 170 170">
                  <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.33.13-9.13-1.9-14.4-6.08-3.34-2.73-7.23-7.38-11.67-13.95-6.52-9.67-11.66-20.21-15.42-31.62-3.76-11.41-5.64-22.39-5.64-32.93 0-14.37 3.6-26.24 10.81-35.61 7.21-9.37 16.26-14.15 27.15-14.34 4.88 0 10.02 1.25 15.42 3.75 5.4 2.5 9.27 3.75 11.6 3.75 2.13 0 6.04-1.25 11.73-3.75 5.69-2.5 10.6-3.69 14.74-3.56 12.01.5 21.68 4.94 29.02 13.32-10.65 6.45-15.85 15.34-15.6 26.68.25 8.95 3.63 16.4 10.14 22.34 6.51 5.95 14.3 9.4 23.37 10.36-2.5 7.45-5.88 14.88-10.14 22.28zM119.22 31.08c0-7.14 2.57-13.84 7.7-20.1 5.14-6.26 11.61-10.08 19.41-11.48.38 1.13.57 2.19.57 3.19 0 7.26-2.7 14.07-8.1 20.43-5.4 6.36-11.89 10.14-19.47 11.34-.06-1.13-.11-2.26-.11-3.38z" />
                </svg>
                <span>Apple</span>
              </button>
            </div>

            <div className="flex items-center gap-3 mb-5">
                <div className="h-px flex-1 bg-slate-800" />
                <span className="text-xs text-slate-500">or use your email</span>
                <div className="h-px flex-1 bg-slate-800" />
              </div>

            {errorMessage && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs text-center font-medium"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label htmlFor="name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="name"
                    type="text"
                    name="name"
                    required
                    autoComplete="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Adebayo Oluwaseun"
                    className={inputClass}
                  />
                </div>
              </div>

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
                <label htmlFor="phone" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Phone number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="phone"
                    type="tel"
                    name="phone"
                    required
                    autoComplete="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+234 800 000 0000"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    required
                    autoComplete="new-password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="At least 8 characters"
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

                {formData.password && (
                  <div className="mt-2 grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1 rounded-full transition-all ${
                          strength >= step
                            ? strength >= 3
                              ? 'bg-emerald-500'
                              : 'bg-amber-500'
                            : 'bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    required
                    autoComplete="new-password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm your password"
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-2.5 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  name="acceptTerms"
                  required
                  checked={formData.acceptTerms}
                  onChange={handleChange}
                  className="mt-0.5 w-4 h-4 rounded bg-slate-900 border-slate-700 text-brand-600 focus:ring-brand-500 focus:ring-offset-slate-950"
                />
                <span className="text-xs text-slate-400 leading-snug">
                  I agree to the{' '}
                  <Link to="/terms" className="text-brand-400 underline">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-brand-400 underline">
                    Privacy Policy
                  </Link>
                </span>
              </label>

              <button
                type="submit"
                disabled={isLoading || !formData.acceptTerms}
                className="w-full py-3 px-4 bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white font-semibold text-xs rounded-xl shadow-lg shadow-brand-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
              >
                {isLoading ? (
                  <span>Creating account...</span>
                ) : (
                  <>
                    <span>Create account</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <p className="text-xs text-slate-400 mt-6 pt-5 border-t border-slate-800/80 text-center">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-brand-400 hover:text-brand-300 transition-colors">
                Sign in
              </Link>
            </p>

            <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Encrypted account setup</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}