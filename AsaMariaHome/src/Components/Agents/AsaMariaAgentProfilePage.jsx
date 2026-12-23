import React, { useState, useEffect, useRef } from 'react';
import {
  User, Mail, Phone, MapPin, ShieldCheck, Camera, Lock, Bell, Key,
  Edit2, Save, Building, Wallet, Shield, Smartphone, Fingerprint, Monitor,
  LogOut, History, Eye, EyeOff, Award, Briefcase, FileText, Copy, Plus,
  Terminal, Radio, Zap, Loader2, X, CheckCircle2, Trash2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BASE_URL } from '../../api/config';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';
import {
  fetchAgentProfileApi,
  updateAgentProfileApi,
  updateAgentPinApi,
  addAgentBankAccountApi,
  removeAgentBankAccountApi,
  updateAgentNotificationsApi
} from '../../api/agent/agentProfileApi.jsx';

const getAvatarUrl = (avatarPath) => {
  if (!avatarPath) return null;
  if (avatarPath.startsWith('http') || avatarPath.startsWith('data:')) return avatarPath;
  return `${BASE_URL}${avatarPath.startsWith('/') ? '' : '/'}${avatarPath}`;
};

export function AsaMariaAgentProfilePage() {
  const { user, updateUser, switchRole } = useAuth();
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('personal');
  const [isEditing, setIsEditing] = useState(false);
  const savedPhone = useRef('');
  const [pinRequest, setPinRequest] = useState(null); // config for the shared PIN modal
  const [pageNotice, setPageNotice] = useState('');

  // Agent Profile Form State
  const [formData, setFormData] = useState({
    name: '',
    agencyName: '',
    agentLicenseNo: '',
    email: '',
    phone: '',
    officeAddress: '',
    bio: '',
    avatar: '',
  });

  // Security & Pin States
  const [hasPinSet, setHasPinSet] = useState(false);
  const [isChangingPin, setIsChangingPin] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [useBiometrics, setUseBiometrics] = useState(true);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [ipWhitelisting, setIpWhitelisting] = useState(true);

  // Settlement Accounts State
  const [bankAccounts, setBankAccounts] = useState([]);
  const [showAddBankModal, setShowAddBankModal] = useState(false);
  const [newBank, setNewBank] = useState({ bankName: '', accountNumber: '', accountName: '' });

  // Notifications State
  const [notifications, setNotifications] = useState({
    escrowAlerts: true,
    inspectionRequests: true,
    securityAlerts: true,
    bidOfferAlerts: true,
  });

  useEffect(() => {
    loadAgentProfile();
  }, []);

  const loadAgentProfile = async () => {
    try {
      setLoading(true);
      const res = await fetchAgentProfileApi();
      const agentData = res.data || res;

      setFormData({
        name: agentData.name || '',
        agencyName: agentData.agencyName || '',
        agentLicenseNo: agentData.agentLicenseNo || '',
        email: agentData.email || '',
        phone: agentData.phone || '',
        officeAddress: agentData.officeAddress || '',
        bio: agentData.bio || '',
        avatar: agentData.avatar || '',
      });

      savedPhone.current = agentData.phone || '';
      setHasPinSet(Boolean(agentData.hasPin || agentData.transactionPin));
      setBankAccounts(agentData.bankAccounts || []);
      if (agentData.notifications) setNotifications(agentData.notifications);

      if (updateUser) updateUser(agentData);
    } catch (error) {
      console.error('Failed to load agent profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const res = await updateAgentProfileApi({ ...formData, phone: savedPhone.current }, file);
      const updated = res.data || res;
      setFormData((prev) => ({ ...prev, avatar: updated.avatar }));
      if (updateUser) updateUser({ avatar: updated.avatar });
    } catch (err) {
      console.error('Failed to upload image:', err);
    }
  };

  const requirePinFirst = () => {
    setShowAddBankModal(false);
    setActiveTab('security');
    setPageNotice('Set your transaction PIN first. You need it to add a bank account or change your phone number.');
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setPageNotice('');
    const newPhone = formData.phone.trim();
    const phoneChanged = newPhone !== '' && newPhone !== savedPhone.current;

    const save = async (pin) => {
      const res = await updateAgentProfileApi(phoneChanged ? { ...formData, phone: newPhone, pin } : formData);
      const updated = res.data || res;
      setFormData((prev) => ({ ...prev, ...updated }));
      savedPhone.current = updated.phone || savedPhone.current;
      if (updateUser) updateUser(updated);
      setIsEditing(false);
    };

    // Changing the phone number needs the PIN. Other details save freely.
    if (!phoneChanged) {
      save().catch((err) => setPageNotice(err.message));
      return;
    }
    if (!hasPinSet) {
      requirePinFirst();
      return;
    }
    setPinRequest({
      title: 'Confirm phone number change',
      description: 'Enter your PIN to update the phone number on your account.',
      details: [{ label: 'New number', value: newPhone }],
      onConfirm: save,
    });
  };

  const handleSavePin = () => {
    if (newPin.length !== 4) return;
    setPageNotice('');

    const save = async (currentPin) => {
      await updateAgentPinApi(newPin, currentPin);
      setHasPinSet(true);
      setIsChangingPin(false);
      setNewPin('');
    };

    // First time: no current PIN exists. Changing: the current PIN is required.
    if (!hasPinSet) {
      save().catch((err) => setPageNotice(err.message));
      return;
    }
    setPinRequest({
      title: 'Enter your current PIN',
      description: 'Confirm it is you before the PIN is changed.',
      onConfirm: save,
    });
  };

  const handleAddBankAccount = (e) => {
    e.preventDefault();
    if (!hasPinSet) {
      requirePinFirst();
      return;
    }
    const bank = { ...newBank };
    setShowAddBankModal(false);
    setPinRequest({
      title: 'Confirm new bank account',
      description: 'Enter your PIN to add this settlement account.',
      details: [
        { label: 'Bank', value: bank.bankName },
        { label: 'Account', value: `\u2022\u2022\u2022\u2022${bank.accountNumber.slice(-4)}` },
        { label: 'Name', value: bank.accountName },
      ],
      onConfirm: async (pin) => {
        const res = await addAgentBankAccountApi({ ...bank, pin });
        setBankAccounts(res.data || res);
        setNewBank({ bankName: '', accountNumber: '', accountName: '' });
      },
    });
  };

  const handleRemoveBankAccount = async (id) => {
    try {
      const res = await removeAgentBankAccountApi(id);
      setBankAccounts(res.data || res);
    } catch (err) {
      console.error('Failed to remove bank account:', err);
    }
  };

  const handleToggleNotification = async (key) => {
    const updated = { ...notifications, [key]: !notifications[key] };
    setNotifications(updated);
    try {
      await updateAgentNotificationsApi(updated);
    } catch (err) {
      console.error('Failed to update notifications:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
        <p className="text-xs font-semibold text-slate-500">Loading agent credentials...</p>
      </div>
    );
  }

  const avatarUrl = getAvatarUrl(formData.avatar);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleAvatarChange}
        accept="image/*"
        className="hidden"
      />

      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="max-w-6xl mx-auto space-y-6 font-sans pb-16">
          {/* Hero Header */}
          <div className="relative bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
            <div className="h-36 sm:h-44 bg-gradient-to-r from-slate-900 via-brand-900 to-emerald-950 relative">
              <div className="absolute top-4 right-4 flex items-center gap-2 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-emerald-500/30">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-[11px] font-mono text-emerald-300 font-semibold uppercase tracking-wider">
                  Enclave Protection: Active
                </span>
              </div>
            </div>

            <div className="px-6 pb-6 pt-0 relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 -mt-16 sm:-mt-20">
                <div className="relative group">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-slate-900 text-white font-bold text-4xl flex items-center justify-center border-4 border-white shadow-xl overflow-hidden bg-gradient-to-br from-brand-700 to-slate-900">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Agent Profile" className="w-full h-full object-cover" />
                    ) : (
                      formData.name?.charAt(0) || 'A'
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-1 right-1 p-2 bg-slate-900/90 hover:bg-black text-white rounded-xl shadow-lg border border-slate-700"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-center sm:text-left space-y-1.5">
                  <div className="flex items-center justify-center sm:justify-start gap-2.5">
                    <h1 className="text-2xl font-bold text-slate-900">{formData.name}</h1>
                    <ShieldCheck className="w-6 h-6 text-emerald-500 fill-emerald-100" />
                  </div>
                  <p className="text-xs text-slate-600 font-medium flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span className="font-semibold text-brand-700">{formData.agencyName || 'Independent Broker'}</span>
                    <span>•</span>
                    <span className="font-mono text-slate-500">{formData.agentLicenseNo || 'N/A'}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-center sm:justify-end gap-2 shrink-0">
                <button
                  onClick={() => switchRole && switchRole(user?.role === 'AGENT' ? 'USER' : 'AGENT')}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs flex items-center gap-2"
                >
                  <Shield className="w-3.5 h-3.5 text-brand-600" />
                  Switch Mode
                </button>
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 text-white shadow-sm flex items-center gap-2"
                >
                  {isEditing ? <Save className="w-3.5 h-3.5" /> : <Edit2 className="w-3.5 h-3.5" />}
                  {isEditing ? 'Save Credentials' : 'Edit Credentials'}
                </button>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200">
            {[
              { id: 'personal', label: 'Agent Credentials', icon: Briefcase },
              { id: 'security', label: 'Agent Security Vault', icon: Lock },
              { id: 'payment', label: 'Escrow Settlement Payouts', icon: Wallet },
              { id: 'preferences', label: 'Real-time Alerts', icon: Bell },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-2 ${
                    isActive ? 'bg-slate-900 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {pageNotice && (
            <div className="flex items-start justify-between gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
              <span>{pageNotice}</span>
              <button type="button" onClick={() => setPageNotice('')} aria-label="Dismiss" className="text-amber-700 hover:text-amber-900">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Personal Profile Tab */}
          {activeTab === 'personal' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Legal Name</label>
                    <input
                      type="text"
                      name="name"
                      disabled={!isEditing}
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Agency / Brokerage Firm</label>
                    <input
                      type="text"
                      name="agencyName"
                      disabled={!isEditing}
                      value={formData.agencyName}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">License Number</label>
                    <input
                      type="text"
                      name="agentLicenseNo"
                      disabled={!isEditing}
                      value={formData.agentLicenseNo}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
                    <input
                      type="email"
                      name="email"
                      disabled
                      value={formData.email}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 text-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phone Line</label>
                    <input
                      type="text"
                      name="phone"
                      disabled={!isEditing}
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Office Address</label>
                    <input
                      type="text"
                      name="officeAddress"
                      disabled={!isEditing}
                      value={formData.officeAddress}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl disabled:bg-slate-50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Bio Overview</label>
                  <textarea
                    name="bio"
                    rows={3}
                    disabled={!isEditing}
                    value={formData.bio}
                    onChange={handleInputChange}
                    className="w-full p-3 text-xs border border-slate-200 rounded-xl disabled:bg-slate-50"
                  />
                </div>

                {isEditing && (
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl"
                    >
                      Save Credentials
                    </button>
                  </div>
                )}
              </form>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Authorization PIN</h3>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-900">Escrow Release PIN</p>
                  <p className="text-[11px] text-slate-500">Required for authorizing deals and funds disclaimers.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsChangingPin(!isChangingPin)}
                  className="px-3 py-1.5 text-xs font-semibold text-brand-600 bg-brand-50 rounded-xl"
                >
                  {hasPinSet ? 'Change PIN' : 'Set PIN'}
                </button>
              </div>

              {isChangingPin ? (
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="password"
                    maxLength={4}
                    placeholder="4-digit PIN"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                    className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl w-36 font-mono text-center"
                  />
                  <button
                    type="button"
                    onClick={handleSavePin}
                    disabled={newPin.length !== 4}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-xl disabled:opacity-50"
                  >
                    Save PIN
                  </button>
                </div>
              ) : (
                <div className="text-xs font-mono text-slate-600">
                  Status: {hasPinSet ? 'Configured (••••)' : 'Not Set'}
                </div>
              )}
            </div>
          )}

          {/* Settlement Accounts Tab */}
          {activeTab === 'payment' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h3 className="text-base font-bold text-slate-900">Agency Settlement Accounts</h3>
                <button
                  type="button"
                  onClick={() => setShowAddBankModal(true)}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Bank Account</span>
                </button>
              </div>

              {bankAccounts.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">No settlement accounts added yet.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {bankAccounts.map((acc) => (
                    <div key={acc._id} className="p-4 border border-slate-200 rounded-2xl flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{acc.bankName}</p>
                        <p className="text-xs font-mono font-bold text-slate-700">{acc.accountNumber}</p>
                        <p className="text-[10px] text-slate-400 uppercase">{acc.accountName}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveBankAccount(acc._id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'preferences' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Notification Preferences</h3>
              {Object.entries(notifications).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between py-2 border-b border-slate-50">
                  <span className="text-xs font-semibold capitalize text-slate-800">
                    {key.replace(/([A-Z])/g, ' $1')}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleNotification(key)}
                    className={`w-11 h-6 rounded-full relative transition-colors ${
                      value ? 'bg-slate-900' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                        value ? 'right-1' : 'left-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Add Bank Modal */}
      {showAddBankModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-xl border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-bold text-slate-900">Add Settlement Bank</h4>
              <button onClick={() => setShowAddBankModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddBankAccount} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Zenith Bank"
                  value={newBank.bankName}
                  onChange={(e) => setNewBank({ ...newBank, bankName: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Account Number</label>
                <input
                  type="text"
                  required
                  placeholder="10 digit account number"
                  value={newBank.accountNumber}
                  onChange={(e) => setNewBank({ ...newBank, accountNumber: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Account Name</label>
                <input
                  type="text"
                  required
                  placeholder="Account owner full name"
                  value={newBank.accountName}
                  onChange={(e) => setNewBank({ ...newBank, accountName: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddBankModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl"
                >
                  Save Bank Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <TransactionPinModal open={!!pinRequest} onClose={() => setPinRequest(null)} {...pinRequest} />
    </div>
  );
}