import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  Building2,
  Award,
  FileCheck,
  Upload,
  CheckCircle2,
  Key,
  Save,
  Check,
  Plus,
  Trash2,
  Wrench,
  Zap,
  BadgeCheck,
} from 'lucide-react';
import {
  getWorkerPortalOverviewApi,
  workerUpdateProfileApi,
} from '../../api/maintenance/maintenance.api';

export function AsaMariaFieldworkProfile() {
  const [profile, setProfile] = useState({
    fullName: '',
    artisanId: '',
    companyName: '',
    phone: '',
    email: '',
    trades: [],
    governmentIdName: 'NIN_Document.pdf',
  });

  const [governmentIdFile, setGovernmentIdFile] = useState(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [securityModalOpen, setSecurityModalOpen] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await getWorkerPortalOverviewApi();
        const w = res.worker || {};
        setProfile({
          fullName: w.name || 'Verified Artisan',
          artisanId: w.artisanId || `AM-ART-${String(w._id || '').slice(-6).toUpperCase()}`,
          companyName: w.companyName || w.name || '',
          phone: w.phone || '',
          email: w.email || '',
          trades:
            w.trades && w.trades.length > 0
              ? w.trades
              : [
                  {
                    id: 'trade-1',
                    tradeName: w.serviceCategory || 'Plumbing & Mechanical Services',
                    status: 'Verified',
                    iconName: 'Plumbing',
                    associationName: '',
                    associationRefNumber: '',
                    executiveName: '',
                    executivePhone: '',
                    workmanshipCertName: 'Certificate_On_File.pdf',
                  },
                ],
          governmentIdName: w.governmentIdName || 'NIN_Document.pdf',
        });
      } catch (err) {
        console.error('Failed to load worker profile:', err);
      }
    };

    loadProfile();
  }, []);

  const handleTradeChange = (index, field, value) => {
    const updatedTrades = [...profile.trades];
    updatedTrades[index][field] = value;
    setProfile((prev) => ({ ...prev, trades: updatedTrades }));
  };

  const handleAddTrade = () => {
    const newTrade = {
      id: `trade-${Date.now()}`,
      tradeName: 'HVAC & Air Conditioning Repair',
      status: 'Pending Verification',
      iconName: 'HVAC',
      associationName: '',
      associationRefNumber: '',
      executiveName: '',
      executivePhone: '',
      workmanshipCertName: 'Not Uploaded',
    };
    setProfile((prev) => ({ ...prev, trades: [...prev.trades, newTrade] }));
  };

  const handleRemoveTrade = (index) => {
    if (profile.trades.length <= 1) {
      alert('At least one registered primary trade is required.');
      return;
    }
    const updatedTrades = profile.trades.filter((_, i) => i !== index);
    setProfile((prev) => ({ ...prev, trades: updatedTrades }));
  };

  const handleFileUpload = (tradeIndex, e) => {
    const file = e.target.files?.[0];
    if (file) {
      const updatedTrades = [...profile.trades];
      updatedTrades[tradeIndex].workmanshipCertName = file.name;
      setProfile((prev) => ({ ...prev, trades: updatedTrades }));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await workerUpdateProfileApi({
        profilePayload: {
          companyName: profile.companyName,
          phone: profile.phone,
          email: profile.email,
          trades: profile.trades,
        },
        governmentIdFile,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save credentials.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-16 text-slate-100 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Artisan Profile & Skill Credentials
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage company details, multi-skill certifications, and trade associations.
          </p>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 self-start sm:self-auto">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <div className="text-left">
            <span className="text-[9px] font-mono uppercase text-slate-500 font-bold block">
              System Status
            </span>
            <span className="text-xs font-black text-emerald-400">AUTHENTICATED ARTISAN ✓</span>
          </div>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center gap-3 text-emerald-400 text-xs font-bold animate-fadeIn">
          <Check className="w-4 h-4 shrink-0" />
          <span>Multi-trade credentials saved and submitted for administrative audit.</span>
        </div>
      )}

      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-amber-500/30 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <BadgeCheck className="w-9 h-9" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-white tracking-tight">{profile.fullName}</h2>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {profile.artisanId}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-bold mt-0.5">{profile.companyName}</p>
              <p className="text-[11px] font-mono text-slate-500 mt-1">
                {profile.email} • {profile.phone}
              </p>
            </div>
          </div>

          <div className="space-y-1.5 w-full md:w-auto border-t md:border-t-0 md:border-l border-slate-800 pt-4 md:pt-0 md:pl-6">
            <span className="text-[10px] font-mono uppercase text-slate-500 font-bold block">
              Verified Multi-Trade Qualifications ({profile.trades.length})
            </span>
            <div className="flex flex-wrap gap-2">
              {profile.trades.map((t, i) => (
                <div
                  key={t.id || i}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border ${
                    t.status === 'Verified'
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                      : 'bg-slate-800/80 text-slate-400 border-slate-700'
                  }`}
                >
                  {t.iconName === 'Electrical' ? (
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Wrench className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  <span>{t.tradeName}</span>
                  {t.status === 'Verified' && (
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 ml-1" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold text-white">Legal Identity (Anti-Fraud Lock)</h2>
            </div>
            <span className="text-[10px] font-mono text-slate-500 uppercase font-bold">
              Non-Transferable
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="text-[10px] font-mono text-slate-500 uppercase font-bold block mb-1">
                Full Legal Name
              </label>
              <input
                type="text"
                value={profile.fullName}
                disabled
                className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2.5 text-slate-400 cursor-not-allowed font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono text-slate-500 uppercase font-bold block mb-1">
                Artisan System ID
              </label>
              <input
                type="text"
                value={profile.artisanId}
                disabled
                className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2.5 text-amber-400 font-mono font-bold cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Building2 className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white">
              Business Enterprise & Contact Information
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="sm:col-span-3">
              <label className="text-[10px] font-mono text-slate-400 uppercase font-bold block mb-1">
                Registered Enterprise / Company Name
              </label>
              <input
                type="text"
                value={profile.companyName}
                onChange={(e) => setProfile({ ...profile, companyName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-amber-500 font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono text-slate-400 uppercase font-bold block mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white font-mono focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[10px] font-mono text-slate-400 uppercase font-bold block mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white font-mono focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold text-white">
                Trade Qualifications & Verification References
              </h2>
            </div>
            <button
              type="button"
              onClick={handleAddTrade}
              className="flex items-center gap-1 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-bold transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Skill Trade</span>
            </button>
          </div>

          <div className="space-y-6">
            {profile.trades.map((trade, idx) => (
              <div
                key={trade.id || idx}
                className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-4 relative"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-400 font-mono text-xs font-bold flex items-center justify-center border border-amber-500/20">
                      #{idx + 1}
                    </span>
                    <h3 className="text-xs font-bold text-white">{trade.tradeName}</h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold border uppercase ${
                        trade.status === 'Verified'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}
                    >
                      {trade.status}
                    </span>
                    {profile.trades.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveTrade(idx)}
                        className="text-slate-500 hover:text-rose-400 p-1 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase font-bold block mb-1">
                      Skill Trade Category
                    </label>
                    <input
                      type="text"
                      value={trade.tradeName}
                      onChange={(e) => handleTradeChange(idx, 'tradeName', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase font-bold block mb-1">
                      Association / Guild Name
                    </label>
                    <input
                      type="text"
                      value={trade.associationName}
                      onChange={(e) => handleTradeChange(idx, 'associationName', e.target.value)}
                      placeholder="e.g. LPAN / NCET"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase font-bold block mb-1">
                      Association Contact Person (President / Exec)
                    </label>
                    <input
                      type="text"
                      value={trade.executiveName}
                      onChange={(e) => handleTradeChange(idx, 'executiveName', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase font-bold block mb-1">
                      Direct Verification Phone Line
                    </label>
                    <input
                      type="text"
                      value={trade.executivePhone}
                      onChange={(e) => handleTradeChange(idx, 'executivePhone', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-emerald-400 font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <label className="text-[10px] font-mono text-slate-400 uppercase font-bold block mb-1">
                    Trade Workmanship Certificate / License
                  </label>
                  <div className="flex items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs">
                    <span className="font-mono text-slate-300 truncate">
                      {trade.workmanshipCertName}
                    </span>
                    <label className="px-3 py-1 bg-slate-950 hover:bg-slate-800 text-amber-400 border border-amber-500/30 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 ml-2">
                      <span>Upload Certificate</span>
                      <input
                        type="file"
                        onChange={(e) => handleFileUpload(idx, e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <FileCheck className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white">Government Identification Document</h2>
          </div>

          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
            <div>
              <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">
                Verified Identity File
              </span>
              <p className="text-slate-200 font-mono mt-0.5">{profile.governmentIdName}</p>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 border border-amber-500/30 rounded-lg text-xs font-bold transition-all cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Replace ID File</span>
              <input
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setGovernmentIdFile(file);
                    setProfile({ ...profile, governmentIdName: file.name });
                  }
                }}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
          <button
            type="button"
            onClick={() => setSecurityModalOpen(true)}
            className="flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-amber-400 transition-colors"
          >
            <Key className="w-4 h-4" />
            <span>High-End Security & Passcode Settings</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Multi-Trade Credentials'}</span>
          </button>
        </div>
      </form>

      {securityModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Security & 2FA Settings</h3>
              </div>
              <button
                onClick={() => setSecurityModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase font-bold block mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase font-bold block mb-1">
                  New Security Passcode
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <button
              onClick={() => setSecurityModalOpen(false)}
              className="w-full py-2.5 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow-lg mt-2"
            >
              Update Security
            </button>
          </div>
        </div>
      )}
    </div>
  );
}