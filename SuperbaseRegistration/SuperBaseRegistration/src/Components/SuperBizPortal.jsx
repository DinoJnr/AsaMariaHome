import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  KeyRound,
  Sparkles,
  UserPlus,
  Mail,
  RefreshCw,
  Eye,
  EyeOff,
  CheckCircle2,
  Trash2,
  Search,
  ArrowRight,
  ShieldCheck,
  Building2,
  Shield,
  UserCheck,
  Ban,
  RotateCcw
} from 'lucide-react';
import {
  authenticateMasterPasscodeApi,
  fetchSuperBizAdminsApi,
  registerSuperBizAdminApi,
  toggleAdminStatusApi,
  deleteAdminApi
} from '../api/superbizAuth.api';

export default function SuperBizPortal() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passcodeAttempt, setPasscodeAttempt] = useState('');
  const [passcodeError, setPasscodeError] = useState(false);
  const [loading, setLoading] = useState(false);

  const [superbizUsers, setSuperbizUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('SUB_ADMIN');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Fetch accounts when gate is passed
  const loadAdmins = async () => {
    try {
      const data = await fetchSuperBizAdminsApi();
      setSuperbizUsers(data);
    } catch (error) {
      console.error('Failed to load admins:', error);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadAdmins();
    }
  }, [isAuthenticated]);

  // GATE AUTHENTICATION VIA BACKEND
  const handleAuthenticate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authenticateMasterPasscodeApi(passcodeAttempt);
      setIsAuthenticated(true);
      setPasscodeError(false);
    } catch (err) {
      setPasscodeError(true);
    } finally {
      setLoading(false);
    }
  };

  // GENERATE SECURE PASSWORD
  const handleGeneratePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
    let gen = "";
    for (let i = 0; i < 12; i++) {
      gen += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(gen);
  };

  // REGISTER NEW SUPERBIZ ADMIN
  const handleRegisterSuperBiz = async (e) => {
    e.preventDefault();

    if (!fullName || !email || !password) {
      alert("Please fill in all fields.");
      return;
    }

    try {
      const response = await registerSuperBizAdminApi({ fullName, email, role, password });
      setSuccessMessage(response.message);
      
      setFullName('');
      setEmail('');
      setRole('SUB_ADMIN');
      setPassword('');

      loadAdmins();
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (error) {
      alert(error.response?.data?.message || 'Registration failed');
    }
  };

  // TOGGLE SUSPEND / ACTIVATE ACCOUNT
  const handleToggleStatus = async (id) => {
    try {
      await toggleAdminStatusApi(id);
      loadAdmins();
    } catch (error) {
      alert('Failed to update admin status.');
    }
  };

  // DELETE ACCOUNT
  const handleDeleteUser = async (id) => {
    if (window.confirm("Permanently delete this administrative account?")) {
      try {
        await deleteAdminApi(id);
        loadAdmins();
      } catch (error) {
        alert('Failed to delete account.');
      }
    }
  };

  // FILTER ACCOUNTS
  const filteredUsers = superbizUsers.filter(u =>
    u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u._id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-sans text-slate-100">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 relative overflow-hidden">
          
          <div className="absolute -top-12 -right-12 w-40 h-40 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

          <div className="text-center space-y-3">
            <div className="w-14 h-14 bg-slate-800 border border-slate-700 text-purple-400 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white">System Gateway</h1>
              <p className="text-xs text-slate-400 mt-1">Restricted administrative access point.</p>
            </div>
          </div>

          <form onSubmit={handleAuthenticate} className="space-y-4">
            <div>
              <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-2">
                Authorization Key
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  placeholder="Enter Master Passcode..."
                  value={passcodeAttempt}
                  onChange={(e) => {
                    setPasscodeAttempt(e.target.value);
                    setPasscodeError(false);
                  }}
                  className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                  autoFocus
                />
              </div>
              {passcodeError && (
                <p className="text-[11px] text-rose-400 font-medium mt-2 flex items-center gap-1">
                  • Invalid Master Passcode. Access Denied.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <span>{loading ? 'Authenticating...' : 'Authenticate & Enter'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-[10px] text-center text-slate-600 font-mono">
            IP Address Encrypted • Unauthorized attempts logged
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-500/10 border border-purple-500/30 text-purple-400 rounded-2xl">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[10px] font-mono font-bold border border-purple-500/30">
                <Sparkles className="w-3 h-3 text-purple-400" />
                <span>SUPERBIZ ADMIN MANAGEMENT</span>
              </div>
              <h1 className="text-2xl font-black text-white tracking-tight mt-1">Portal Account Provisioning</h1>
            </div>
          </div>

<button
  onClick={() => {
    localStorage.removeItem('superbiz_token');
    setIsAuthenticated(false);
  }}
  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 rounded-xl text-xs font-mono font-bold transition-all self-start sm:self-auto"
>
  Lock Gate & Exit
</button>
        </div>

        {successMessage && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-2xl text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl">
            <div>
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-purple-400" />
                <span>Register New Portal Admin</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Assign account level permissions below. Sub Admins will not have access to System Settings.
              </p>
            </div>

            <form onSubmit={handleRegisterSuperBiz} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1.5">Full Name</label>
                <input
                  type="text"
                  placeholder="e.g., Executive Admin"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl text-white font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1.5">Assigned Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    placeholder="e.g., admin@superbiz.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-3 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1.5">Administrative Level / Role</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('SUB_ADMIN')}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      role === 'SUB_ADMIN' 
                        ? 'bg-blue-600/10 border-blue-500 text-blue-300' 
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold">
                      <Shield className="w-3.5 h-3.5" />
                      <span>Sub Admin</span>
                    </div>
                    <span className="text-[10px] text-slate-500 mt-1">Operational only. No access to Settings.</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('SUPER_ADMIN')}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      role === 'SUPER_ADMIN' 
                        ? 'bg-purple-600/10 border-purple-500 text-purple-300' 
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Super Admin</span>
                    </div>
                    <span className="text-[10px] text-slate-500 mt-1">Full System & Settings Access.</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-300">Set Password</label>
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="text-[10px] font-mono text-purple-400 hover:text-purple-300 flex items-center gap-1 font-bold"
                  >
                    <RefreshCw className="w-3 h-3" /> Auto-Generate
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter or generate password..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pr-10 pl-3 py-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-[11px] text-slate-400 leading-relaxed">
                {role === 'SUPER_ADMIN' ? (
                  <span className="text-purple-300">
                    <strong>Super Admin Notice:</strong> Has full privilege to modify portal security, create/suspend sub-admins, and access System Settings.
                  </span>
                ) : (
                  <span className="text-blue-300">
                    <strong>Sub Admin Notice:</strong> Can manage listings, users, and daily operations, but cannot open System Settings or manage security configurations.
                  </span>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-purple-600 hover:bg-purple-500 text-white font-black rounded-xl shadow-lg shadow-purple-600/20 transition-all flex items-center justify-center gap-2"
              >
                <UserCheck className="w-4 h-4" />
                <span>Create Admin Account</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search by name, email, or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 font-mono text-[10px] uppercase tracking-wider border-b border-slate-800">
                      <th className="p-4">Admin Account</th>
                      <th className="p-4">Role / Scope</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-slate-500 font-medium">
                          No registered admin accounts found.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((user) => (
                        <tr key={user._id} className="hover:bg-slate-800/40 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-xl font-black flex items-center justify-center shrink-0 text-xs ${
                                user.role === 'SUPER_ADMIN' 
                                  ? 'bg-purple-600/20 border border-purple-500/30 text-purple-300' 
                                  : 'bg-blue-600/20 border border-blue-500/30 text-blue-300'
                              }`}>
                                {user.fullName.charAt(0)}
                              </div>
                              <div>
                                <p className="font-extrabold text-white">{user.fullName}</p>
                                <p className="text-[11px] font-mono text-slate-400 mt-0.5">{user.email}</p>
                              </div>
                            </div>
                          </td>

                          <td className="p-4">
                            {user.role === 'SUPER_ADMIN' ? (
                              <span className="px-2.5 py-1 bg-purple-500/10 text-purple-300 border border-purple-500/30 rounded-lg text-[10px] font-mono font-bold inline-flex items-center gap-1">
                                <ShieldCheck className="w-3 h-3 text-purple-400" />
                                SUPER ADMIN
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 bg-blue-500/10 text-blue-300 border border-blue-500/30 rounded-lg text-[10px] font-mono font-bold inline-flex items-center gap-1">
                                <Shield className="w-3 h-3 text-blue-400" />
                                SUB ADMIN
                              </span>
                            )}
                          </td>

                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                              user.status === 'ACTIVE' 
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            }`}>
                              {user.status}
                            </span>
                          </td>

                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => handleToggleStatus(user._id)}
                                className={`p-2 rounded-lg transition-all ${
                                  user.status === 'ACTIVE'
                                    ? 'text-slate-500 hover:text-amber-400 hover:bg-amber-500/10'
                                    : 'text-emerald-400 hover:bg-emerald-500/10'
                                }`}
                                title={user.status === 'ACTIVE' ? "Suspend Admin" : "Re-activate Admin"}
                              >
                                {user.status === 'ACTIVE' ? <Ban className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
                              </button>

                              <button
                                onClick={() => handleDeleteUser(user._id)}
                                className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                                title="Delete Account"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}