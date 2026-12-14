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
  Scale,
  Wrench,
  FileCheck,
  Briefcase,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';
import { registerLegalApi, registerWorkforceApi } from '../../api/partnerAuth.api';

export const WORKFORCE_TRADE_CATEGORIES = [
  'Plumbing & Pipe Leakage',
  'Electrical Circuit & Lighting',
  'AC & Appliance Repair',
  'Carpentry, Doors & Locks',
  'Compound Sanitation & Waste',
];

export function AsaMariaWorkerRegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [role, setRole] = useState('LEGAL');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    legalRollNumber: '',
    serviceCategory: WORKFORCE_TRADE_CATEGORIES[0],
    acceptTerms: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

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

    setIsLoading(true);
    setErrorMessage('');

    try {
      let response;
      if (role === 'LEGAL') {
        response = await registerLegalApi({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          legalRollNumber: formData.legalRollNumber,
        });
      } else {
        response = await registerWorkforceApi({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          serviceCategory: formData.serviceCategory || WORKFORCE_TRADE_CATEGORIES[0],
        });
      }

      if (login) {
        const userPayload = response.data || response.legal || response.worker;
        login(userPayload, response.token);
      }

      const targetDashboard = role === 'LEGAL' ? '/legal/dashboard' : '/fieldwork/dashboard';
      navigate(targetDashboard);
    } catch (error) {
      console.error('Registration error:', error);
      setErrorMessage(
        error.response?.data?.message || 'Registration failed. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-brand-500/15 rounded-full blur-3xl pointer-events-none" />

      <div className="absolute top-6 left-6 z-20">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-all text-xs font-semibold backdrop-blur-md shadow-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
      </div>

      <div className="w-full max-w-md relative z-10 my-8 pt-12 sm:pt-0">
        <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl shadow-black/50">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-slate-800/80 border border-slate-700/50 mb-3 shadow-inner">
              <AsaMariaLogo className="h-10 w-auto" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Partner Registration
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Join as a verified legal counsel or service specialist
            </p>
          </div>

          {errorMessage && (
            <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2 text-rose-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="p-1 bg-slate-950/60 rounded-2xl grid grid-cols-2 gap-1 border border-slate-800 mb-6">
            <button
              type="button"
              onClick={() => {
                setRole('LEGAL');
                setErrorMessage('');
              }}
              className={`py-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                role === 'LEGAL'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Legal Counsel</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('SERVICE');
                setErrorMessage('');
              }}
              className={`py-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                role === 'SERVICE'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Field Workforce</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Full Name / Firm Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  placeholder={role === 'LEGAL' ? 'Barr. Chukwuma Ezekwesili' : 'FixIt Pro Services Ltd'}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950/60 text-xs text-white placeholder-slate-500 border border-slate-800 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Official Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="partner@asamaria.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950/60 text-xs text-white placeholder-slate-500 border border-slate-800 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="tel"
                  name="phone"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+234 800 000 0000"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950/60 text-xs text-white placeholder-slate-500 border border-slate-800 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
              </div>
            </div>

            {role === 'LEGAL' ? (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  SCN Roll Number (NBA Registration)
                </label>
                <div className="relative">
                  <FileCheck className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    name="legalRollNumber"
                    required
                    value={formData.legalRollNumber}
                    onChange={handleChange}
                    placeholder="SCN012345"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950/60 text-xs text-white placeholder-slate-500 border border-slate-800 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Primary Service Specialization
                </label>
                <div className="relative">
                  <Briefcase className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <select
                    name="serviceCategory"
                    value={formData.serviceCategory}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950/60 text-xs text-white border border-slate-800 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all appearance-none"
                  >
                    {WORKFORCE_TRADE_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-950/60 text-xs text-white placeholder-slate-500 border border-slate-800 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-2.5 text-slate-500 hover:text-slate-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-1">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="acceptTerms"
                  required
                  checked={formData.acceptTerms}
                  onChange={handleChange}
                  className="mt-0.5 w-4 h-4 rounded bg-slate-950 border-slate-800 text-emerald-600 focus:ring-emerald-500 focus:ring-offset-slate-900"
                />
                <span className="text-xs text-slate-400 leading-tight">
                  I accept the{' '}
                  <Link to="/terms" className="text-emerald-400 underline">
                    Professional Partner Terms
                  </Link>{' '}
                  and compliance policies.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading || !formData.acceptTerms}
              className="w-full py-3 px-4 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-semibold text-xs rounded-xl shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {isLoading ? (
                <span>Registering Partner...</span>
              ) : (
                <>
                  <span>Complete Partner Setup</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="text-center mt-6 pt-6 border-t border-slate-800/80">
            <p className="text-xs text-slate-400">
              Already registered as a partner?{' '}
              <Link
                to="/partner/login"
                className="font-bold text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                Partner Sign In
              </Link>
            </p>
          </div>
        </div>

        <div className="mt-6 text-center flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Vetted Partner Access Control</span>
        </div>
      </div>
    </div>
  );
}