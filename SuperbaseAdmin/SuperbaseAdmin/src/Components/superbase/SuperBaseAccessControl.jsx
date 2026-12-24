import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  UserPlus,
  Search,
  KeyRound,
  Mail,
  Lock,
  Unlock,
  Trash2,
  Edit3,
  CheckCircle2,
  XCircle,
  X,
  Eye,
  EyeOff,
  Sparkles,
  RefreshCw,
  Home,
  Wallet,
  Wrench,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  fetchWorkersApi,
  registerWorkerApi,
  updateWorkerAccessApi,
  toggleWorkerStatusApi,
  deleteWorkerApi,
} from '../../api/superbaseApi/superBaseAccessControl.api';

const PORTALS = [
  {
    id: 'home_admin',
    name: 'Home Admin Portal',
    shortName: 'Home Admin',
    description: 'Core dashboard for site operations and system configuration.',
    icon: Home,
    color: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    id: 'financial_portal',
    name: 'Financial Portal',
    shortName: 'Financials',
    description: 'Ledger management, payout approvals, and transaction logs.',
    icon: Wallet,
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'property_care',
    name: 'Property Care & Maintenance Desk',
    shortName: 'Property Care',
    description: 'Work order routing, site inspection, and maintenance tracking.',
    icon: Wrench,
    color: 'bg-amber-50 text-amber-700 border-amber-200',
  },
];

export default function SuperBaseAccessControl() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPortal, setFilterPortal] = useState('ALL');

  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    companyEmail: '',
    password: '',
    transactionPin: '',
    allowedPortals: [],
    hasAllAccess: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);

  const loadWorkers = async () => {
    setLoading(true);
    try {
      const data = await fetchWorkersApi();
      setWorkers(data);
    } catch (err) {
      console.error('Failed to load workers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkers();
  }, []);

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    let generated = '';
    for (let i = 0; i < 10; i++) {
      generated += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData((prev) => ({ ...prev, password: generated }));
  };

  const handleOpenRegister = () => {
    setEditingWorker(null);
    setShowPassword(false);
    setShowPin(false);
    setFormData({
      fullName: '',
      companyEmail: '',
      password: '',
      transactionPin: '',
      allowedPortals: ['home_admin'],
      hasAllAccess: false,
    });
    setIsRegisterModalOpen(true);
  };

  const handleOpenEdit = (worker) => {
    setEditingWorker(worker);
    setShowPassword(false);
    setShowPin(false);
    setFormData({
      fullName: worker.fullName,
      companyEmail: worker.companyEmail,
      password: '',
      transactionPin: '',
      allowedPortals: worker.allowedPortals || [],
      hasAllAccess: worker.hasAllAccess || false,
    });
    setIsRegisterModalOpen(true);
  };

  const handleTogglePortal = (portalId) => {
    setFormData((prev) => {
      const isSelected = prev.allowedPortals.includes(portalId);
      const updatedPortals = isSelected
        ? prev.allowedPortals.filter((id) => id !== portalId)
        : [...prev.allowedPortals, portalId];

      const allSelected = PORTALS.every((p) => updatedPortals.includes(p.id));

      return {
        ...prev,
        allowedPortals: updatedPortals,
        hasAllAccess: allSelected,
      };
    });
  };

  const handleToggleAllAccess = (e) => {
    const isChecked = e.target.checked;
    setFormData((prev) => ({
      ...prev,
      hasAllAccess: isChecked,
      allowedPortals: isChecked ? PORTALS.map((p) => p.id) : [],
    }));
  };

  const handleSubmitWorker = async (e) => {
    e.preventDefault();

    if (!formData.fullName || !formData.companyEmail) {
      alert("Please fill in the worker's name and assigned Gmail address.");
      return;
    }

    if (!editingWorker && !formData.password) {
      alert('Please set or generate an initial password for this account.');
      return;
    }

    if (formData.transactionPin && !/^\d{4}$/.test(formData.transactionPin)) {
      alert('Transaction PIN must be exactly 4 digits (or leave it blank for now).');
      return;
    }

    if (formData.allowedPortals.length === 0) {
      alert('Please assign access to at least one portal.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingWorker) {
        await updateWorkerAccessApi(editingWorker._id, formData);
      } else {
        await registerWorkerApi(formData);
      }
      setIsRegisterModalOpen(false);
      loadWorkers();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed. Please check inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSuspend = async (workerId) => {
    try {
      await toggleWorkerStatusApi(workerId);
      loadWorkers();
    } catch (err) {
      alert('Failed to update account status.');
    }
  };

  const handleDeleteWorker = async (workerId) => {
    if (
      window.confirm(
        'Are you sure you want to delete this account? The worker will immediately lose access to all portals.'
      )
    ) {
      try {
        await deleteWorkerApi(workerId);
        loadWorkers();
      } catch (err) {
        alert('Failed to delete staff account.');
      }
    }
  };

  const filteredWorkers = workers.filter((w) => {
    const matchesSearch =
      w.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.companyEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w._id && w._id.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesPortal =
      filterPortal === 'ALL'
        ? true
        : w.allowedPortals && w.allowedPortals.includes(filterPortal);

    return matchesSearch && matchesPortal;
  });

  return (
    <div className="space-y-6 pb-16 max-w-7xl mx-auto font-sans p-4 text-slate-900">
      <div className="bg-slate-900 p-6 sm:p-8 rounded-3xl text-white shadow-2xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-mono font-bold mb-3 border border-blue-500/30">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              <span>Internal Provisioning Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Staff Account Provisioning & Access Control
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
              Register company staff accounts and manage portal access & Transaction PINs directly from Super Base Admin.
            </p>
          </div>

          <button
            onClick={handleOpenRegister}
            className="px-5 py-3 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-2xl text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-lg hover:shadow-blue-600/30 transition-all shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register New Staff Account</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PORTALS.map((portal) => {
          const Icon = portal.icon;
          const assignedCount = workers.filter((w) => w.allowedPortals?.includes(portal.id)).length;

          return (
            <div
              key={portal.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className={`p-2.5 rounded-xl border ${portal.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono font-black px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg">
                  {assignedCount} Staff Assigned
                </span>
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">{portal.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{portal.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search staff name, company Gmail, or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            onClick={() => setFilterPortal('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              filterPortal === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Accounts ({workers.length})
          </button>
          {PORTALS.map((portal) => (
            <button
              key={portal.id}
              onClick={() => setFilterPortal(portal.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                filterPortal === portal.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {portal.shortName}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-900 text-white font-mono text-[11px] uppercase tracking-wider">
                <th className="p-4">Staff Member & Assigned Gmail</th>
                <th className="p-4">Portal Permissions</th>
                <th className="p-4">Transaction PIN</th>
                <th className="p-4">Account Status</th>
                <th className="p-4 text-center">Manage Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500 font-medium">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />
                    Loading staff accounts...
                  </td>
                </tr>
              ) : filteredWorkers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500 font-medium">
                    No provisioned staff accounts found.
                  </td>
                </tr>
              ) : (
                filteredWorkers.map((worker) => (
                  <tr key={worker._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-900 text-white font-black flex items-center justify-center shrink-0 text-xs">
                          {worker.fullName.charAt(0)}
                        </div>
                        <div>
                          <p className="font-extrabold text-slate-900">{worker.fullName}</p>
                          <p className="text-[11px] font-mono text-slate-500 flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3 text-slate-400" />
                            {worker.companyEmail}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="p-4">
                      <div className="flex flex-wrap gap-1.5 max-w-xs">
                        {worker.hasAllAccess ? (
                          <span className="px-2.5 py-1 bg-purple-100 text-purple-800 border border-purple-300 font-mono font-bold text-[10px] rounded-md inline-flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-purple-600" />
                            FULL ACCESS (ALL PORTALS)
                          </span>
                        ) : (
                          worker.allowedPortals?.map((pId) => {
                            const pObj = PORTALS.find((p) => p.id === pId);
                            if (!pObj) return null;
                            const PIcon = pObj.icon;
                            return (
                              <span
                                key={pId}
                                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border flex items-center gap-1 ${pObj.color}`}
                              >
                                <PIcon className="w-3 h-3" />
                                {pObj.shortName}
                              </span>
                            );
                          })
                        )}
                      </div>
                    </td>

                    <td className="p-4">
                      {worker.hasPin ? (
                        <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold border bg-emerald-50 text-emerald-700 border-emerald-200 inline-flex items-center gap-1">
                          <KeyRound className="w-3 h-3 text-emerald-600" />
                          PIN Configured
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(worker)}
                          className="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold border bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100 inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <AlertCircle className="w-3 h-3 text-amber-600" />
                          Not Set — Set PIN
                        </button>
                      )}
                    </td>

                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold border inline-flex items-center gap-1 ${
                          worker.accountStatus === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {worker.accountStatus === 'ACTIVE' ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <XCircle className="w-3 h-3 text-rose-600" />
                        )}
                        {worker.accountStatus}
                      </span>
                    </td>

                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(worker)}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Access</span>
                        </button>

                        <button
                          onClick={() => handleToggleSuspend(worker._id)}
                          className="p-1.5 bg-amber-50 border border-amber-300 text-amber-700 rounded-lg"
                        >
                          {worker.accountStatus === 'SUSPENDED' ? (
                            <Unlock className="w-3.5 h-3.5" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          onClick={() => handleDeleteWorker(worker._id)}
                          className="p-1.5 bg-white border border-slate-200 text-slate-500 hover:text-rose-600 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {isRegisterModalOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full my-8 p-6 sm:p-8 relative shadow-2xl space-y-6">
            <button
              onClick={() => setIsRegisterModalOpen(false)}
              className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h2 className="text-xl font-black text-slate-900">
                {editingWorker
                  ? `Edit Access: ${editingWorker.fullName}`
                  : 'Provision New Internal Staff Account'}
              </h2>
            </div>

            <form onSubmit={handleSubmitWorker} className="space-y-6 text-xs">
              <div className="space-y-4 bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Full Name</label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Assigned Company Gmail Address
                  </label>
                  <input
                    type="email"
                    value={formData.companyEmail}
                    onChange={(e) => setFormData({ ...formData, companyEmail: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl"
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700">
                      {editingWorker ? 'Reset Password (Optional)' : 'Assigned Password'}
                    </label>
                    <button
                      type="button"
                      onClick={generateRandomPassword}
                      className="text-[10px] font-mono font-bold text-blue-600 flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> Auto-Generate
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full p-2.5 pr-10 bg-white border border-slate-200 rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                      {editingWorker?.hasPin
                        ? 'Reset 4-Digit Transaction PIN (Optional)'
                        : 'Set 4-Digit Transaction PIN (Optional)'}
                    </label>
                    {editingWorker?.hasPin ? (
                      <span className="text-[10px] font-mono font-bold text-emerald-700">
                        Currently Configured
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono font-bold text-amber-600">
                        Not Set Yet
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPin ? 'text' : 'password'}
                      maxLength={4}
                      placeholder="e.g. 1234 (leave blank to keep unchanged)"
                      value={formData.transactionPin}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          transactionPin: e.target.value.replace(/\D/g, ''),
                        })
                      }
                      className="w-full p-2.5 pr-10 bg-white border border-slate-200 rounded-xl font-mono tracking-widest"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-3 bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h3 className="font-extrabold text-slate-900 text-xs uppercase font-mono">
                    Assigned Portal Access
                  </h3>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasAllAccess}
                      onChange={handleToggleAllAccess}
                      className="w-4 h-4 rounded text-purple-600"
                    />
                    <span className="font-bold text-purple-700 text-xs">Full Access</span>
                  </label>
                </div>

                <div className="space-y-2.5">
                  {PORTALS.map((portal) => (
                    <label
                      key={portal.id}
                      className="flex items-center gap-3 p-3 rounded-xl border bg-white cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={formData.allowedPortals.includes(portal.id)}
                        onChange={() => handleTogglePortal(portal.id)}
                        className="w-4 h-4 rounded text-slate-900"
                      />
                      <span className="font-bold text-slate-900">{portal.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-slate-900 text-white rounded-xl font-extrabold flex items-center gap-2 disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>Save Staff Access</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
