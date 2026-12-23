import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Lock,
  KeyRound,
  Shield,
  ShieldCheck,
  AlertTriangle,
  Globe,
  Sliders,
  CheckCircle2,
  Save,
  Server,
  Zap,
  Clock,
  Eye,
  EyeOff,
  Loader2
} from 'lucide-react';
import { getSystemSettingsApi, updateSystemSettingsApi } from '../../api/superbaseApi/superBaseSettings.api';

export default function SuperBaseSettings() {
  // Read current user role dynamically from local session
  const [currentUserRole] = useState(() => {
    try {
      const stored = localStorage.getItem('user') || localStorage.getItem('supabase_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.role || 'SUB_ADMIN';
      }
    } catch (e) {
      console.error('Error parsing session role:', e);
    }
    return 'SUB_ADMIN';
  });

  const isSuperAdmin = currentUserRole === 'SUPER_ADMIN';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // System Controls State
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [blockSubAdminLogins, setBlockSubAdminLogins] = useState(false);
  const [forceMFA, setForceMFA] = useState(true);

  // Security Policies State
  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = useState('30');
  const [allowedIpList, setAllowedIpList] = useState('');
  const [masterKey, setMasterKey] = useState('');
  const [showMasterKey, setShowMasterKey] = useState(false);

  const [saveSuccess, setSaveSuccess] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [hasMasterKey, setHasMasterKey] = useState(false);

  // Hydrate settings from backend
  const fetchSettings = async () => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setLoadFailed(false);
      const data = await getSystemSettingsApi();
      if (data) {
        setMaintenanceMode(!!data.maintenanceMode);
        setBlockSubAdminLogins(!!data.blockSubAdminLogins);
        setForceMFA(data.forceMFA !== undefined ? !!data.forceMFA : true);
        setSessionTimeoutMinutes(data.sessionTimeoutMinutes || '30');
        setAllowedIpList(data.allowedIpList || '');
        setHasMasterKey(!!data.hasMasterKey);
      }
    } catch (err) {
      console.error('Failed to load settings:', err);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [isSuperAdmin]);

  // Handle Settings Save
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess('');
    setErrorMessage('');

    try {
      const payload = {
        maintenanceMode,
        blockSubAdminLogins,
        forceMFA,
        sessionTimeoutMinutes,
        allowedIpList,
        ...(masterKey && { masterKey }), // only sent when changing it
      };

      const response = await updateSystemSettingsApi(payload);
      if (masterKey) {
        setMasterKey('');
        setHasMasterKey(true);
      }
      setSaveSuccess(response.message || 'High-security policy changes applied and deployed to system gateway.');
      setTimeout(() => setSaveSuccess(''), 5000);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Failed to apply system settings.');
    } finally {
      setSaving(false);
    }
  };

  // Emergency switches apply as soon as they are confirmed
  const toggleEmergency = async (field, value, setter, label) => {
    if (!window.confirm(`${value ? 'Turn ON' : 'Turn OFF'} "${label}" now?`)) return;
    setSaving(true);
    setErrorMessage('');
    try {
      await updateSystemSettingsApi({ [field]: value });
      setter(value);
      setSaveSuccess(`${label} is now ${value ? 'ON' : 'OFF'}.`);
      setTimeout(() => setSaveSuccess(''), 5000);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Failed to apply system settings.');
    } finally {
      setSaving(false);
    }
  };

  // RESTRICTED VIEW: SUB ADMIN ACCESS DENIED SCREEN
  if (!isSuperAdmin) {
    return (
      <div className="max-w-4xl mx-auto my-12 p-8 bg-slate-900 border border-rose-500/30 rounded-3xl text-center space-y-6 shadow-2xl relative overflow-hidden font-sans">
        <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="w-16 h-16 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-2xl flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2 max-w-md mx-auto">
          <h2 className="text-xl font-black text-white">Access Restricted: Super Admin Only</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Your current account level (<span className="text-blue-400 font-mono font-bold">SUB_ADMIN</span>) does not have authorization to view or configure core security policies.
          </p>
        </div>

        <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl inline-block text-[11px] font-mono text-slate-500">
          Security Incident ID: <span className="text-rose-400">ERR-SEC-403-UNAUTHORIZED</span>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] font-mono text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin mr-2 text-purple-400" />
        <span>Decrypting System Settings...</span>
      </div>
    );
  }

  if (loadFailed) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 text-center text-xs text-rose-400 space-y-3">
        <p>Could not load the settings, so editing is disabled.</p>
        <button type="button" onClick={fetchSettings} className="px-4 py-2 bg-purple-600 text-white rounded-xl font-bold">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 font-sans text-slate-100">
      
      {/* PAGE HEADER */}
      <div className="border-b border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 text-[10px] font-mono font-bold border border-rose-500/20 mb-2">
            <Lock className="w-3 h-3" />
            <span>ROOT SECURITY & SYSTEM GOVERNANCE</span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">Core System Settings</h1>
          <p className="text-xs text-slate-400 mt-1">Configure global platform security, emergency controls, and gate access protocols.</p>
        </div>

        <div className="px-3 py-1.5 bg-purple-500/10 border border-purple-500/30 text-purple-300 rounded-xl font-mono text-xs font-bold flex items-center gap-2 self-start sm:self-auto">
          <ShieldCheck className="w-4 h-4 text-purple-400" />
          <span>SUPER ADMIN AUTHORIZED</span>
        </div>
      </div>

      {/* NOTIFICATION BANNERS */}
      {saveSuccess && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-lg">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-lg">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* SECTION 1: EMERGENCY OVERRIDE & KILL-SWITCHES */}
      <div className="bg-slate-900 border border-rose-500/20 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-rose-500/5 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center gap-3 border-b border-slate-800/80 pb-4">
          <div className="p-2 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/20">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-white">Emergency Controls & Intercepts</h2>
            <p className="text-xs text-slate-400">Immediate system-wide actions in response to operational security breaches.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`p-4 rounded-2xl border transition-all ${
            maintenanceMode ? 'bg-rose-950/30 border-rose-500/40' : 'bg-slate-950 border-slate-800'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <AlertTriangle className={`w-4 h-4 ${maintenanceMode ? 'text-rose-400' : 'text-slate-500'}`} />
                Full System Lock (Maintenance)
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={() => toggleEmergency('maintenanceMode', !maintenanceMode, setMaintenanceMode, 'Full System Lock')}
                className={`w-11 h-6 rounded-full transition-colors relative ${
                  maintenanceMode ? 'bg-rose-500' : 'bg-slate-800'
                }`}
              >
                <div className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                  maintenanceMode ? 'left-6' : 'left-1'
                }`} />
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
              Pauses all public-facing operations. Only Super Admins will retain access.
            </p>
          </div>

          <div className={`p-4 rounded-2xl border transition-all ${
            blockSubAdminLogins ? 'bg-amber-950/30 border-amber-500/40' : 'bg-slate-950 border-slate-800'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <Shield className={`w-4 h-4 ${blockSubAdminLogins ? 'text-amber-400' : 'text-slate-500'}`} />
                Suspend All Sub Admin Access
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={() => toggleEmergency('blockSubAdminLogins', !blockSubAdminLogins, setBlockSubAdminLogins, 'Suspend Sub Admin Access')}
                className={`w-11 h-6 rounded-full transition-colors relative ${
                  blockSubAdminLogins ? 'bg-amber-500' : 'bg-slate-800'
                }`}
              >
                <div className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                  blockSubAdminLogins ? 'left-6' : 'left-1'
                }`} />
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
              Instantly terminates active Sub Admin sessions and prevents new Sub Admin logins.
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 2: HIGH-END SECURITY & AUTHENTICATION POLICIES */}
      <form onSubmit={handleSaveSettings} className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="flex items-center gap-3 border-b border-slate-800/80 pb-4">
              <Sliders className="w-5 h-5 text-purple-400" />
              <h2 className="text-base font-extrabold text-white">Authentication & Session Rules</h2>
            </div>

            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between p-3.5 bg-slate-950 border border-slate-800 rounded-xl">
                <div>
                  <p className="font-bold text-white">Enforce Mandatory MFA</p>
                  <p className="text-[11px] text-slate-500">Saved only: 2FA is not yet enforced at login.</p>
                </div>
                <input
                  type="checkbox"
                  checked={forceMFA}
                  onChange={(e) => setForceMFA(e.target.checked)}
                  className="w-4 h-4 accent-purple-500 rounded cursor-pointer"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Inactivity Session Timeout (Minutes, not yet enforced)</span>
                </label>
                <select
                  value={sessionTimeoutMinutes}
                  onChange={(e) => setSessionTimeoutMinutes(e.target.value)}
                  className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="15">15 Minutes (Strict)</option>
                  <option value="30">30 Minutes (Recommended)</option>
                  <option value="60">60 Minutes</option>
                  <option value="120">120 Minutes</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-purple-400" />
                  <span>Master Access Gate Key</span>
                </label>
                <div className="relative">
                  <input
                    type={showMasterKey ? "text" : "password"}
                    value={masterKey}
                    onChange={(e) => setMasterKey(e.target.value)}
                    autoComplete="new-password"
                    placeholder={hasMasterKey ? 'Key is set. Type to replace it' : 'Set a new key'}
                    className="w-full pr-10 pl-3 py-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowMasterKey(!showMasterKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showMasterKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">This key grants access through the initial landing gateway screen.</p>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="flex items-center gap-3 border-b border-slate-800/80 pb-4">
              <Globe className="w-5 h-5 text-blue-400" />
              <h2 className="text-base font-extrabold text-white">Network & IP Whitelisting</h2>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1.5">Allowed CIDR Blocks / IP Addresses</label>
                <textarea
                  rows={4}
                  value={allowedIpList}
                  onChange={(e) => setAllowedIpList(e.target.value)}
                  placeholder="Enter 1 IP or CIDR per line..."
                  className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-white focus:outline-none focus:ring-2 focus:ring-purple-500 leading-relaxed"
                />
                <p className="text-[10px] text-slate-500 mt-1">Admin requests from outside this list are rejected. Leave empty to allow all.</p>
              </div>

              <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2 text-[11px] font-mono">
                <div className="flex items-center justify-between text-slate-400">
                  <span>Server Node Status:</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <Server className="w-3 h-3" /> ONLINE
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Encryption Protocol:</span>
                  <span className="text-white">TLS 1.3 / AES-256</span>
                </div>
              </div>
            </div>
          </div>

        </div>

        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={saving}
            className="px-8 py-4 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs rounded-2xl shadow-xl shadow-purple-600/20 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Apply Core Security Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
}