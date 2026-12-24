import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  Building2,
  FileText,
  Phone,
  User,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { AsaMariaLogo } from "../logo/AsaMariaLogo";
import {
  loginBuildHomeStaffApi,
  registerPartnerFirmApi,
} from "../../api/buildHomeAuth.api";

export function AsaMariaAdminBuildHomeAuth({ onAuthSuccess }) {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [formData, setFormData] = useState({
    companyName: "",
    contactPerson: "",
    email: "",
    phone: "",
    regNumber: "",
    password: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");

    try {
      let response;
      if (isSignUp) {
        response = await registerPartnerFirmApi(formData);
      } else {
        response = await loginBuildHomeStaffApi({
          email: formData.email,
          password: formData.password,
        });
      }

      const userPayload = response.user || response.partner || response;

      if (onAuthSuccess) {
        onAuthSuccess(userPayload);
      }

      navigate("/dashboard");
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message ||
          "Authentication failed. Please verify your credentials and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 relative overflow-hidden font-sans">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-amber-500/5 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative z-10">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to landing page
        </Link>

        <div className="flex items-center gap-3.5">
          <AsaMariaLogo className="w-11 h-11" />
          <div>
            <h2 className="text-base font-black text-white tracking-tight">
              ASAMARIA
            </h2>
            <p className="text-[11px] font-mono text-amber-400 font-bold uppercase">
              Construction Partner Portal
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(false);
              setErrorMessage("");
            }}
            className={`py-2.5 rounded-lg transition-all cursor-pointer ${
              !isSignUp
                ? "bg-slate-800 text-amber-400 shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Portal Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsSignUp(true);
              setErrorMessage("");
            }}
            className={`py-2.5 rounded-lg transition-all cursor-pointer ${
              isSignUp
                ? "bg-slate-800 text-amber-400 shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Register Partner Firm
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-xl text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp ? (
            <>
              <div className="space-y-1">
                <label className="text-[11px] font-mono text-slate-300">
                  Company / Firm Name
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Civil Engineering Ltd."
                    value={formData.companyName}
                    onChange={(e) =>
                      setFormData({ ...formData, companyName: e.target.value })
                    }
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-amber-500 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-mono text-slate-300">
                    Primary Contact Person
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                    <input
                      type="text"
                      required
                      placeholder="Engr. John Doe"
                      value={formData.contactPerson}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          contactPerson: e.target.value,
                        })
                      }
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-amber-500 outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-mono text-slate-300">
                    Official Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                    <input
                      type="tel"
                      required
                      placeholder="+234 800 000 0000"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-amber-500 outline-none font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono text-slate-300">
                  Business / CAC Registration ID
                </label>
                <div className="relative">
                  <FileText className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="RC-12345678"
                    value={formData.regNumber}
                    onChange={(e) =>
                      setFormData({ ...formData, regNumber: e.target.value })
                    }
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-amber-500 outline-none font-mono"
                  />
                </div>
              </div>
            </>
          ) : null}

          <div className="space-y-1">
            <label className="text-[11px] font-mono text-slate-300">
              {isSignUp ? "Official Business Email" : "Email Address"}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
              <input
                type="email"
                required
                placeholder={
                  isSignUp ? "contact@apexcivil.com" : "officer@asamaria.com"
                }
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-amber-500 outline-none font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-mono text-slate-300">
                Password
              </label>
              {!isSignUp && (
                <Link
                  to="/forgot-password?role=CONSTRUCTION"
                  className="text-[11px] font-mono font-bold text-amber-400 hover:text-amber-300 transition-colors"
                >
                  Forgot password?
                </Link>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••••••"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-amber-500 outline-none font-mono"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3.5 top-2.5 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                {isSignUp
                  ? "Register Engineering Partner Firm"
                  : "Authenticate & Access Console"}
              </>
            )}
          </button>
        </form>

        <p className="text-[11px] text-center text-slate-500 leading-normal">
          {isSignUp
            ? "By registering, your firm agrees to receive project briefs and submit 3-tier BOQ quotes through the AsaMaria Network."
            : "Access is monitored for authorized partners and AsaMaria consulting team personnel."}
        </p>
      </div>
    </div>
  );
}