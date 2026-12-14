import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Search,
  Wallet,
  Receipt,
  Eye,
  Phone,
  Mail,
  MapPin,
  Bell,
  X,
  Lock,
  Filter,
  Edit3,
  Snowflake,
  Ban,
  Trash2,
  Save,
  Home,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  getAllUsersApi,
  adminUpdateUserApi,
  adminDeleteUserApi,
} from '../../api/superbaseApi/superBaseAccessControl.api';

// Normalize MongoDB User document to UI structure
const normalizeUser = (u) => {
  const escrows = Array.isArray(u.cautionEscrows) ? u.cautionEscrows : [];
  const activeEscrowSum = escrows
    .filter((e) => ['Active Tenancy', 'Inspection Pending'].includes(e.status))
    .reduce((sum, e) => sum + (Number(e.cautionAmount) || 0), 0);

  const hasBank = Array.isArray(u.bankAccounts) && u.bankAccounts.length > 0;
  const tier = hasBank && u.address ? 'TIER 2 VERIFIED' : 'TIER 1 BASIC';

  return {
    ...u,
    id: u._id || u.id,
    fullName: u.name || u.fullName || 'Unnamed User',
    primaryLocation: u.address || 'Not provided',
    accountStatus: u.accountStatus || 'ACTIVE',
    walletBalance: Number(u.walletBalance) || 0,
    escrowLocked: activeEscrowSum,
    kyc: {
      tier,
      bankLinked: hasBank,
      addressSet: Boolean(u.address),
    },
    cautionEscrows: escrows,
    transactions: Array.isArray(u.transactions) ? u.transactions : [],
    bankAccounts: Array.isArray(u.bankAccounts) ? u.bankAccounts : [],
    notifications: u.notifications || {
      emailAlerts: true,
      smsAlerts: false,
      escrowUpdates: true,
      securityAlerts: true,
    },
  };
};

export default function SupabaseUser() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTierFilter, setSelectedTierFilter] = useState('ALL');

  // Modals & Active Tab States
  const [selectedUserModal, setSelectedUserModal] = useState(null);
  const [activeTab, setActiveTab] = useState('personal');

  // Edit Profile Form State
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await getAllUsersApi();
      const rawList = res?.user || res?.users || res?.data || (Array.isArray(res) ? res : []);
      const normalized = rawList.map(normalizeUser);
      setUsers(normalized);
      setError('');

      setSelectedUserModal((prev) => {
        if (!prev) return null;
        const fresh = normalized.find((item) => item.id === prev.id);
        return fresh || prev;
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load registered users.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Initial load + live 10s polling
  useEffect(() => {
    fetchUsers(false);
    const interval = setInterval(() => fetchUsers(true), 10000);
    return () => clearInterval(interval);
  }, [fetchUsers]);

  // Account Control Handlers
  const handleToggleFreeze = async (userId) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const nextStatus = target.accountStatus === 'FROZEN' ? 'ACTIVE' : 'FROZEN';

    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, accountStatus: nextStatus } : u))
    );
    if (selectedUserModal?.id === userId) {
      setSelectedUserModal((prev) => ({ ...prev, accountStatus: nextStatus }));
    }

    try {
      await adminUpdateUserApi(userId, { accountStatus: nextStatus });
    } catch {
      fetchUsers(true);
    }
  };

  const handleToggleSuspend = async (userId) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const nextStatus = target.accountStatus === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';

    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, accountStatus: nextStatus } : u))
    );
    if (selectedUserModal?.id === userId) {
      setSelectedUserModal((prev) => ({ ...prev, accountStatus: nextStatus }));
    }

    try {
      await adminUpdateUserApi(userId, { accountStatus: nextStatus });
    } catch {
      fetchUsers(true);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to permanently delete this user account? This action cannot be undone.')) {
      return;
    }
    try {
      await adminDeleteUserApi(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      setSelectedUserModal(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete user.');
    }
  };

  const handleStartEditing = () => {
    setEditFormData({
      name: selectedUserModal.fullName,
      email: selectedUserModal.email,
      phone: selectedUserModal.phone,
      address: selectedUserModal.address || '',
      bio: selectedUserModal.bio || '',
    });
    setIsEditing(true);
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const res = await adminUpdateUserApi(selectedUserModal.id, editFormData);
      const updated = normalizeUser(res?.data || { ...selectedUserModal, ...editFormData });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setSelectedUserModal(updated);
      setIsEditing(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  // Directory Totals
  const totalCustomers = users.length;
  const totalWalletFunds = users.reduce((acc, u) => acc + u.walletBalance, 0);
  const totalEscrowFunds = users.reduce((acc, u) => acc + u.escrowLocked, 0);

  // Filter Users
  const filteredUsers = users.filter((u) => {
    const query = searchQuery.toLowerCase();
    const matchesQuery =
      u.fullName.toLowerCase().includes(query) ||
      (u.email || '').toLowerCase().includes(query) ||
      (u.phone || '').toLowerCase().includes(query) ||
      String(u.id).toLowerCase().includes(query) ||
      u.primaryLocation.toLowerCase().includes(query);

    const matchesTier =
      selectedTierFilter === 'ALL' ||
      (selectedTierFilter === 'TIER 2' && u.kyc.tier.includes('TIER 2')) ||
      (selectedTierFilter === 'TIER 1' && u.kyc.tier.includes('TIER 1'));

    return matchesQuery && matchesTier;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-28 text-slate-400 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
        <p className="text-xs font-mono">Loading registered users from database…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16 max-w-7xl mx-auto font-sans p-4 text-slate-900">
      {/* 1. DIRECTORY HEADER & METRICS */}
      <div className="bg-slate-900 p-6 sm:p-8 rounded-3xl text-white shadow-2xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-mono font-bold mb-3 border border-emerald-500/30">
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              <span>Live Registered User Directory</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">End Users & Customer Control</h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Live directory of all registered buyers and tenants. Manage profiles, account restrictions, caution escrows, and transactions.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
            <div className="px-3 py-2 text-center">
              <p className="text-[10px] font-mono text-slate-400 uppercase">Total User</p>
              <p className="text-lg font-black font-mono text-white mt-0.5">{totalCustomers}</p>
            </div>
            <div className="px-3 py-2 text-center border-l border-slate-800">
              <p className="text-[10px] font-mono text-slate-400 uppercase">Wallet Balances</p>
              <p className="text-lg font-black font-mono text-emerald-400 mt-0.5">
                ₦{(totalWalletFunds / 1000000).toFixed(2)}M
              </p>
            </div>
            <div className="px-3 py-2 text-center border-l border-slate-800 col-span-2 sm:col-span-1">
              <p className="text-[10px] font-mono text-slate-400 uppercase">Caution Escrow</p>
              <p className="text-lg font-black font-mono text-amber-400 mt-0.5">
                ₦{(totalEscrowFunds / 1000000).toFixed(2)}M
              </p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={() => fetchUsers(false)}
            className="px-3 py-1 rounded-lg bg-rose-500/20 font-bold flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* 2. SEARCH AND FILTER CONTROLS */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email, phone, address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-slate-900 shadow-xs"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          <span className="text-xs font-bold text-slate-500 flex items-center gap-1 shrink-0">
            <Filter className="w-3.5 h-3.5" /> Profile Tier:
          </span>
          {['ALL', 'TIER 2', 'TIER 1'].map((tier) => (
            <button
              key={tier}
              onClick={() => setSelectedTierFilter(tier)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                selectedTierFilter === tier
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tier}
            </button>
          ))}
        </div>
      </div>

      {/* 3. USER DIRECTORY TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-900 text-white font-mono text-[11px] uppercase tracking-wider">
                <th className="p-4">Customer Info</th>
                <th className="p-4">Status</th>
                <th className="p-4">Contact & Address</th>
                <th className="p-4">Profile Tier</th>
                <th className="p-4">Wallet</th>
                <th className="p-4">Caution Escrow</th>
                <th className="p-4 text-center">Quick Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500 font-medium">
                    No matching end-users found in the directory.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {u.avatar ? (
                          <img
                            src={u.avatar}
                            alt={u.fullName}
                            className="w-9 h-9 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-xl bg-slate-900 text-emerald-400 font-black text-xs flex items-center justify-center shrink-0 border border-slate-800">
                            {u.fullName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="font-extrabold text-slate-900">{u.fullName}</p>
                          <p className="text-[10px] font-mono text-slate-400">{String(u.id).slice(-8)}</p>
                        </div>
                      </div>
                    </td>

                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold border ${
                          u.accountStatus === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : u.accountStatus === 'FROZEN'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {u.accountStatus}
                      </span>
                    </td>

                    <td className="p-4 space-y-0.5">
                      <p className="text-slate-700 font-medium">{u.email}</p>
                      <p className="text-slate-500 font-mono text-[11px]">{u.phone}</p>
                    </td>

                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {u.kyc.tier}
                      </span>
                    </td>

                    <td className="p-4 font-mono font-bold text-slate-900">
                      ₦{u.walletBalance.toLocaleString()}
                    </td>

                    <td className="p-4 font-mono font-black text-amber-600">
                      ₦{u.escrowLocked.toLocaleString()}
                    </td>

                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedUserModal(u);
                            setIsEditing(false);
                            setActiveTab('personal');
                          }}
                          className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs inline-flex items-center gap-1 shadow-xs transition-all"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Profile</span>
                        </button>

                        <button
                          onClick={() => handleToggleFreeze(u.id)}
                          className={`p-1.5 rounded-lg border transition-all ${
                            u.accountStatus === 'FROZEN'
                              ? 'bg-sky-100 border-sky-300 text-sky-800'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-sky-50'
                          }`}
                          title={u.accountStatus === 'FROZEN' ? 'Unfreeze Account' : 'Freeze Transactions'}
                        >
                          <Snowflake className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleToggleSuspend(u.id)}
                          className={`p-1.5 rounded-lg border transition-all ${
                            u.accountStatus === 'SUSPENDED'
                              ? 'bg-rose-100 border-rose-300 text-rose-800'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-rose-50'
                          }`}
                          title={u.accountStatus === 'SUSPENDED' ? 'Reactivate Account' : 'Suspend Account'}
                        >
                          <Ban className="w-3.5 h-3.5" />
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

      {/* 4. FULL USER MANAGEMENT MODAL */}
      {selectedUserModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full my-8 p-6 sm:p-8 relative shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedUserModal(null)}
              className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-900 text-emerald-400 font-black text-2xl flex items-center justify-center border-2 border-slate-800 shadow-md">
                  {selectedUserModal.fullName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-extrabold text-slate-900">{selectedUserModal.fullName}</h2>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                        selectedUserModal.accountStatus === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : selectedUserModal.accountStatus === 'FROZEN'
                          ? 'bg-sky-50 text-sky-700 border-sky-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {selectedUserModal.accountStatus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">{selectedUserModal.id} • {selectedUserModal.role}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-200">
                <button
                  onClick={() => handleToggleFreeze(selectedUserModal.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                    selectedUserModal.accountStatus === 'FROZEN'
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-white text-sky-700 border-sky-200 hover:bg-sky-50'
                  }`}
                >
                  <Snowflake className="w-3.5 h-3.5" />
                  {selectedUserModal.accountStatus === 'FROZEN' ? 'Unfreeze Account' : 'Freeze Transacts'}
                </button>

                <button
                  onClick={() => handleToggleSuspend(selectedUserModal.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                    selectedUserModal.accountStatus === 'SUSPENDED'
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5" />
                  {selectedUserModal.accountStatus === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}
                </button>

                <button
                  onClick={() => handleDeleteUser(selectedUserModal.id)}
                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>

            {/* Profile Navigation Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-1">
              {[
                { id: 'personal', label: 'Personal & Edit', icon: Users },
                { id: 'services', label: `Caution Escrows (${selectedUserModal.cautionEscrows.length})`, icon: Home },
                { id: 'security', label: 'Preferences & Security', icon: Lock },
                { id: 'financials', label: `Banks & Ledger (${selectedUserModal.transactions.length})`, icon: Wallet },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: PERSONAL DETAILS & EDIT FORM */}
            {activeTab === 'personal' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-sm">Account & Information</h3>
                  {!isEditing ? (
                    <button
                      onClick={handleStartEditing}
                      className="px-3 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Information
                    </button>
                  ) : (
                    <button
                      onClick={handleSaveProfile}
                      disabled={saving}
                      className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" /> {saving ? 'Saving…' : 'Save Changes'}
                    </button>
                  )}
                </div>

                {!isEditing ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4 bg-slate-50 p-5 rounded-2xl border border-slate-200 text-xs">
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase block">Full Legal Name</label>
                        <p className="font-bold text-slate-800 text-sm mt-0.5">{selectedUserModal.fullName}</p>
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase block">Email Address</label>
                        <p className="font-bold text-slate-800 text-sm mt-0.5 flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {selectedUserModal.email}
                        </p>
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase block">Phone Number</label>
                        <p className="font-bold text-slate-800 text-sm mt-0.5 font-mono flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {selectedUserModal.phone}
                        </p>
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase block">Primary Address</label>
                        <p className="font-bold text-slate-800 text-sm mt-0.5 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {selectedUserModal.primaryLocation}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4 bg-slate-50 p-5 rounded-2xl border border-slate-200 text-xs">
                      <h4 className="font-bold text-slate-900 border-b border-slate-200 pb-2">Account Profile Status</h4>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl">
                          <span className="font-bold text-slate-700">Settlement Bank Linked</span>
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-mono font-bold text-[10px] rounded border border-emerald-200">
                            {selectedUserModal.kyc.bankLinked ? 'LINKED' : 'NONE'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl">
                          <span className="font-bold text-slate-700">Terms Accepted</span>
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-mono font-bold text-[10px] rounded border border-emerald-200">
                            {selectedUserModal.acceptTerms ? 'ACCEPTED' : 'PENDING'}
                          </span>
                        </div>
                        {selectedUserModal.bio && (
                          <div className="p-3 bg-white border border-slate-200 rounded-xl">
                            <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Bio</span>
                            <p className="text-slate-700">{selectedUserModal.bio}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Full Name</label>
                        <input
                          type="text"
                          value={editFormData.name}
                          onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-medium"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Email Address</label>
                        <input
                          type="email"
                          value={editFormData.email}
                          onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-medium"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Phone Number</label>
                        <input
                          type="text"
                          value={editFormData.phone}
                          onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-medium font-mono"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Address</label>
                        <input
                          type="text"
                          value={editFormData.address}
                          onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-medium"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Bio</label>
                      <textarea
                        rows={3}
                        value={editFormData.bio}
                        onChange={(e) => setEditFormData({ ...editFormData, bio: e.target.value })}
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-medium"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: CAUTION ESCROWS */}
            {activeTab === 'services' && (
              <div className="space-y-4 text-xs">
                <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">Caution Escrows & Tenancies</h3>
                {selectedUserModal.cautionEscrows.length > 0 ? (
                  <div className="space-y-3">
                    {selectedUserModal.cautionEscrows.map((escrow, idx) => (
                      <div
                        key={escrow._id || escrow.bookingId || idx}
                        className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold text-slate-400">{escrow.bookingId}</span>
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-mono font-bold rounded">
                              {escrow.status}
                            </span>
                          </div>
                          <h4 className="font-extrabold text-slate-900 text-sm">{escrow.propertyTitle}</h4>
                          <p className="text-slate-500 text-[11px]">
                            Category: {escrow.category} • Inspection Window: {escrow.inspectionWindowHours || 72}h
                          </p>
                        </div>
                        <div className="text-right sm:border-l sm:border-slate-200 sm:pl-4 shrink-0">
                          <p className="text-[10px] font-mono text-slate-400 uppercase">Caution Escrow</p>
                          <p className="font-mono font-black text-amber-600 text-sm">
                            ₦{(Number(escrow.cautionAmount) || 0).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">
                    No caution escrows logged for this user.
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: NOTIFICATION & SECURITY PREFERENCES */}
            {activeTab === 'security' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {[
                  ['Email Alerts', selectedUserModal.notifications?.emailAlerts],
                  ['SMS Alerts', selectedUserModal.notifications?.smsAlerts],
                  ['Escrow Updates', selectedUserModal.notifications?.escrowUpdates],
                  ['Security Alerts', selectedUserModal.notifications?.securityAlerts],
                ].map(([label, enabled]) => (
                  <div key={label} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                    <span className="font-bold text-slate-900 flex items-center gap-2">
                      <Bell className="w-4 h-4 text-slate-600" /> {label}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded font-mono font-bold text-[10px] ${
                        enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {enabled ? 'ENABLED' : 'OFF'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 4: SETTLEMENT BANKS & TRANSACTIONS */}
            {activeTab === 'financials' && (
              <div className="space-y-6 text-xs">
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">Linked Bank Accounts</h4>
                  {selectedUserModal.bankAccounts.length > 0 ? (
                    <div className="space-y-2">
                      {selectedUserModal.bankAccounts.map((bank, idx) => (
                        <div key={bank._id || idx} className="p-4 bg-white rounded-xl border border-slate-200 flex items-center justify-between">
                          <div>
                            <p className="font-bold text-slate-900">{bank.bankName}</p>
                            <p className="font-mono text-slate-600 text-xs">{bank.accountNumber}</p>
                            <p className="text-slate-400 text-[10px]">{bank.accountName}</p>
                          </div>
                          {bank.isPrimary && (
                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-mono font-bold text-[10px] rounded border border-emerald-200">
                              PRIMARY
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400">No settlement bank account linked yet.</p>
                  )}
                </div>

                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">User Transaction History</h4>
                  {selectedUserModal.transactions.length > 0 ? (
                    <div className="divide-y divide-slate-200 bg-white rounded-xl border border-slate-200 overflow-hidden">
                      {selectedUserModal.transactions.map((tx, idx) => (
                        <div key={tx._id || tx.txRef || idx} className="p-3 flex items-center justify-between">
                          <div>
                            <p className="font-bold text-slate-900">{tx.title}</p>
                            <p className="text-[10px] text-slate-400">
                              {tx.category} • {tx.txRef} • {tx.createdAt ? new Date(tx.createdAt).toLocaleDateString('en-NG') : ''}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className={`font-mono font-bold ${tx.type === 'credit' ? 'text-emerald-600' : 'text-slate-900'}`}>
                              {tx.type === 'credit' ? '+' : '-'}₦{Math.abs(Number(tx.amount) || 0).toLocaleString()}
                            </p>
                            <span className="text-[9px] font-mono text-slate-400 uppercase">{tx.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400">No transactions recorded for this user.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}