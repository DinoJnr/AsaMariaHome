import React, { useState, useEffect } from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  Camera, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { getLegalProfileApi, updateAccountSecurityApi } from '../../api/legal/legalProfile.api';

export function AccountSecuritySettings() {
  const [profile, setProfile] = useState({
    fullName: '',
    email: '',
    phone: '',
    avatarUrl: '',
  });

  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        setLoading(true);
        const res = await getLegalProfileApi();
        if (isMounted && res.data?.profile) {
          const p = res.data.profile;
          setProfile({
            fullName: p.fullName || p.leadCounsel || '',
            email: p.email || '',
            phone: p.phone || '',
            avatarUrl: p.avatarUrl || '',
          });
          setAvatarPreview(p.avatarUrl || '');
        }
      } catch (err) {
        if (isMounted) setErrorMessage(err?.response?.data?.message || 'Could not load account details.');
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    setErrorMessage('');

    try {
      if (avatarFile) {
        const formData = new FormData();
        formData.append('fullName', profile.fullName);
        formData.append('email', profile.email);
        formData.append('phone', profile.phone);
        formData.append('avatar', avatarFile);
        await updateAccountSecurityApi(formData);
      } else {
        await updateAccountSecurityApi(profile);
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setErrorMessage(err?.response?.data?.message || 'Failed to update account.');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
        <span>Loading account security...</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto font-sans text-slate-100 space-y-8 pb-12">
      <div className="p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl backdrop-blur-xl shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Security Center</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Account & Security Center</h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Manage your personal practitioner profile, photo, and contact details.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleProfileSave} className="p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl space-y-6 backdrop-blur-xl shadow-2xl">
        <div className="border-b border-slate-800/80 pb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Personal Identity Profile</h2>
            <p className="text-xs text-slate-400">Update your public name, contact details, and profile photo</p>
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
          >
            {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isSaving ? 'Updating...' : saveSuccess ? 'Saved Successfully!' : 'Save Account Changes'}</span>
          </button>
        </div>

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* AVATAR UPLOAD */}
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative group">
            <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-emerald-500/40 shadow-xl bg-slate-950 flex items-center justify-center font-bold text-xl text-emerald-400">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Practitioner Avatar" className="w-full h-full object-cover" />
              ) : (
                profile.fullName.charAt(0) || 'L'
              )}
            </div>
            <label className="absolute bottom-1 right-1 p-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 hover:text-white cursor-pointer shadow-lg hover:bg-emerald-500 transition-all">
              <Camera className="w-4 h-4" />
              <input type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} />
            </label>
          </div>
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-sm font-bold text-white">Practitioner Photo</h3>
            <p className="text-xs text-slate-400">Supports PNG, JPG or WEBP. Max size 5MB.</p>
            <p className="text-[11px] text-emerald-400 font-medium">Rendered on official conveyance audit logs</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-emerald-400" />
              Full Name
            </label>
            <input
              type="text"
              value={profile.fullName}
              onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
              className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-white focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 focus:outline-none transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-teal-400" />
                Email Address
              </span>
              <span className="text-[10px] text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 flex items-center gap-1">
                <CheckCircle2 className="w-2.5 h-2.5" /> Verified
              </span>
            </label>
            <input
              type="email"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-white focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 focus:outline-none transition-all"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-amber-400" />
              Direct Phone / SMS Line
            </label>
            <input
              type="text"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-white focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 focus:outline-none transition-all font-mono"
            />
          </div>
        </div>
      </form>
    </div>
  );
}

export default AccountSecuritySettings;