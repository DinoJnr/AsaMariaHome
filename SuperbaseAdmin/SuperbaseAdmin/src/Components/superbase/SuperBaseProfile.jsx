import React, { useState, useEffect } from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  ShieldCheck, 
  Shield, 
  KeyRound, 
  Save, 
  CheckCircle2, 
  Laptop, 
  Lock,
  Building2,
  Sparkles,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { 
  getAdminProfileApi, 
  updateAdminProfileApi, 
  updateAdminPasswordApi 
} from '../../api/supabaseApi';

export default function SuperBaseProfile() {
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState({
    id: '',
    fullName: '',
    email: '',
    phone: '',
    role: 'SUB_ADMIN',
    designation: 'Admin Operations Officer',
    accountCreated: '',
    lastLogin: 'Active Session'
  });

  const isSuperAdmin = userProfile.role === 'SUPER_ADMIN';

  // Form State
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('');
  
  // Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Status Banners
  const [infoMessage, setInfoMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Load Admin Profile from backend
  const fetchProfile = async () => {
    setLoading(true);
    try {
      const data = await getAdminProfileApi();
      const profile = {
        id: data._id || data.id || 'SB-ADM-001',
        fullName: data.fullName || 'Admin User',
        email: data.email || '',
        phone: data.phone || '',
        role: data.role || 'SUB_ADMIN',
        designation: data.designation || (data.role === 'SUPER_ADMIN' ? 'Lead Governance & Security Officer' : 'Admin Operations Officer'),
        accountCreated: data.createdAt ? new Date(data.createdAt).toLocaleDateString() : 'Active Member',
        lastLogin: 'Active Now (Lagos, NG)'
      };

      setUserProfile(profile);
      setFullName(profile.fullName);
      setPhone(profile.phone);
      setDesignation(profile.designation);
    } catch (err) {
      // Fallback to local storage if API call fails
      const stored = JSON.parse(localStorage.getItem('user') || '{}');
      if (stored) {
        setUserProfile(prev => ({
          ...prev,
          fullName: stored.fullName || stored.name || 'Admin User',
          email: stored.email || '',
          phone: stored.phone || '',
          role: stored.role || 'SUB_ADMIN'
        }));
        setFullName(stored.fullName || stored.name || '');
        setPhone(stored.phone || '');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  // Handle Info Submit
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setInfoMessage('');
    setErrorMessage('');

    try {
      await updateAdminProfileApi({ fullName, phone, designation });
      setUserProfile(prev => ({
        ...prev,
        fullName,
        phone,
        designation
      }));
      setInfoMessage('Profile details updated successfully.');
      setTimeout(() => setInfoMessage(''), 4000);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Failed to update profile details.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Handle Password Submit
  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      alert("New passwords do not match!");
      return;
    }

    setSavingPassword(true);
    setPasswordMessage('');

    try {
      await updateAdminPasswordApi({ currentPassword, newPassword });
      setPasswordMessage('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordMessage(''), 4000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] font-mono text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin mr-2 text-amber-500" />
        <span>Loading Profile Details...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 font-sans text-slate-100">
      
      {/* PAGE TITLE BAR */}
      <div className="border-b border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 text-[10px] font-mono font-bold border border-amber-500/20 mb-2">
            <User className="w-3 h-3" />
            <span>ACCOUNT GOVERNANCE</span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">Admin Profile & Preferences</h1>
          <p className="text-xs text-slate-400 mt-1">Manage your administrator credentials, contact information, and security settings.</p>
        </div>

        {/* ROLE BADGE */}
        <div className="self-start sm:self-auto">
          {isSuperAdmin ? (
            <div className="px-3.5 py-2 bg-purple-500/10 border border-purple-500/30 text-purple-300 rounded-2xl font-mono text-xs font-bold flex items-center gap-2 shadow-lg shadow-purple-500/5">
              <ShieldCheck className="w-4 h-4 text-purple-400" />
              <span>ROOT SUPER ADMIN</span>
            </div>
          ) : (
            <div className="px-3.5 py-2 bg-blue-500/10 border border-blue-500/30 text-blue-300 rounded-2xl font-mono text-xs font-bold flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-400" />
              <span>OPERATIONAL SUB ADMIN</span>
            </div>
          )}
        </div>
      </div>

      {/* TOP USER CARD SUMMARY */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex items-center gap-4">
          <div className={`w-16 h-16 rounded-2xl font-black text-xl flex items-center justify-center font-mono border ${
            isSuperAdmin 
              ? 'bg-purple-600/20 border-purple-500/40 text-purple-300' 
              : 'bg-blue-600/20 border-blue-500/40 text-blue-300'
          }`}>
            {userProfile.fullName ? userProfile.fullName.split(' ').map(n => n[0]).join('') : 'SA'}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-white">{userProfile.fullName}</h2>
              {isSuperAdmin && (
                <span className="p-1 bg-purple-500/20 text-purple-300 rounded-md" title="Root Access Unlocked">
                  <Sparkles className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 font-medium">{userProfile.designation}</p>
            <p className="text-xs font-mono text-amber-400/80">{userProfile.email}</p>
          </div>
        </div>

        {/* METRICS */}
        <div className="flex items-center gap-6 border-t md:border-t-0 md:border-l border-slate-800 pt-4 md:pt-0 md:pl-8 font-mono text-xs text-slate-400 w-full md:w-auto justify-between md:justify-start">
          <div>
            <div className="text-[10px] text-slate-500 uppercase">System Scope</div>
            <div className="font-bold text-white mt-0.5">
              {isSuperAdmin ? 'Unrestricted (Full Control)' : 'Standard (No Settings)'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase">Account Active Since</div>
            <div className="font-bold text-white mt-0.5">{userProfile.accountCreated}</div>
          </div>
        </div>
      </div>

      {/* FORM GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT FORM: PERSONAL DETAILS (7 Cols) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <User className="w-4 h-4 text-amber-400" />
              <span>Personal Information</span>
            </h3>
            <span className="text-[10px] font-mono text-slate-500">ID: {userProfile.id}</span>
          </div>

          {infoMessage && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{infoMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-xl text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-300 mb-1.5">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl text-white font-medium focus:outline-none focus:border-amber-500"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-300 mb-1.5">Email Address (Read Only)</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
                  <input
                    type="email"
                    value={userProfile.email}
                    disabled
                    className="w-full pl-9 pr-3 py-3 bg-slate-950/60 border border-slate-800/60 rounded-xl text-slate-500 font-mono cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1.5">Phone Contact</label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-300 mb-1.5">Role / Designation Title</label>
              <div className="relative">
                <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full pl-9 pr-3 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white font-medium focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl shadow-lg shadow-amber-500/10 transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Save Profile Changes</span>
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN: SECURITY & ACCESS SCOPE (5 Cols) */}
        <div className="lg:col-span-5 space-y-8">
          
          {/* PASSWORD CHANGE PANEL */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="border-b border-slate-800/80 pb-4">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-400" />
                <span>Authentication Credentials</span>
              </h3>
            </div>

            {passwordMessage && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{passwordMessage}</span>
              </div>
            )}

            <form onSubmit={handleUpdatePassword} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1.5">Current Passcode</label>
                <input
                  type="password"
                  placeholder="••••••••••••"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-white focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1.5">New Password</label>
                <input
                  type="password"
                  placeholder="Enter new password..."
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-white focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1.5">Confirm New Password</label>
                <input
                  type="password"
                  placeholder="Confirm new password..."
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-white focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl border border-slate-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4 text-amber-400" />}
                <span>Update Credentials</span>
              </button>
            </form>
          </div>

          {/* ACTIVE SESSION INFO */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 font-mono text-xs">
            <h4 className="font-bold text-white flex items-center gap-2">
              <Laptop className="w-4 h-4 text-amber-400" />
              <span>Active Session Audit</span>
            </h4>
            
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-[11px]">
              <div className="flex items-center justify-between text-slate-400">
                <span>Last Authenticated:</span>
                <span className="text-slate-200 font-bold">{userProfile.lastLogin}</span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span>Access Level:</span>
                <span className={isSuperAdmin ? 'text-purple-400 font-bold' : 'text-blue-400 font-bold'}>
                  {userProfile.role}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span>IP Address:</span>
                <span className="text-slate-200">102.89.23.11 (Encrypted)</span>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}