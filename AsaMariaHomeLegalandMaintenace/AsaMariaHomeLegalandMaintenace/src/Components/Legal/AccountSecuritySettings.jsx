import React, { useState, useEffect, useRef } from 'react';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';
import {
  User,
  Mail,
  Phone,
  Camera,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Lock,
  Key,
  Wallet,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { getLegalProfileApi, updateAccountSecurityApi,  updatePinApi,
  addBankAccountApi,
  removeBankAccountApi, } from '../../api/legal/legalProfile.api';
// import {
//   updatePinApi,
//   addBankAccountApi,
//   removeBankAccountApi,
// } from '../../api/users/userProfileApi';

export function AccountSecuritySettings() {
  const [activeTab, setActiveTab] = useState('personal');

  const [profile, setProfile] = useState({
    fullName: '',
    email: '',
    phone: '',
    avatarUrl: '',
  });

  const savedPhone = useRef('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [pageNotice, setPageNotice] = useState('');

  // Security & Transaction PIN States
  const [hasPinSet, setHasPinSet] = useState(false);
  const [isChangingPin, setIsChangingPin] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [pinRequest, setPinRequest] = useState(null);

  // Settlement Accounts States
  const [bankAccounts, setBankAccounts] = useState([]);
  const [showAddBankModal, setShowAddBankModal] = useState(false);
  const [newBank, setNewBank] = useState({
    bankName: '',
    accountNumber: '',
    accountName: '',
  });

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
          savedPhone.current = p.phone || '';

          const pinExists = Boolean(
            p.hasPin ||
              p.isPinSet ||
              p.hasTransactionPin ||
              p.transactionPin ||
              p.pin
          );
          setHasPinSet(pinExists);

          if (Array.isArray(p.bankAccounts) && p.bankAccounts.length > 0) {
            setBankAccounts(p.bankAccounts);
          } else if (p.bankName && p.accountNumber) {
            setBankAccounts([
              {
                _id: 'primary-legal-bank',
                bankName: p.bankName,
                accountNumber: p.accountNumber,
                accountName: p.accountName || p.fullName || p.leadCounsel || '',
              },
            ]);
          }
        }
      } catch (err) {
        if (isMounted) {
          setErrorMessage(err?.response?.data?.message || 'Could not load account details.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const requirePinFirst = () => {
    setShowAddBankModal(false);
    setActiveTab('security');
    setPageNotice(
      'Set your transaction PIN first. You need it to add a settlement bank account or change your phone number.'
    );
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleProfileSave = (e) => {
    e.preventDefault();
    setErrorMessage('');
    setPageNotice('');

    const newPhone = profile.phone.trim();
    const phoneChanged = newPhone !== '' && newPhone !== savedPhone.current;

    const save = async (pin) => {
      setIsSaving(true);
      setSaveSuccess(false);
      try {
        if (avatarFile) {
          const formData = new FormData();
          formData.append('fullName', profile.fullName);
          formData.append('email', profile.email);
          formData.append('phone', newPhone);
          if (pin) formData.append('pin', pin);
          formData.append('avatar', avatarFile);
          await updateAccountSecurityApi(formData);
        } else {
          await updateAccountSecurityApi(
            phoneChanged ? { ...profile, phone: newPhone, pin } : profile
          );
        }

        savedPhone.current = newPhone;
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      } catch (err) {
        setErrorMessage(err?.response?.data?.message || 'Failed to update account.');
        throw err;
      } finally {
        setIsSaving(false);
      }
    };

    if (!phoneChanged) {
      save().catch(() => {});
      return;
    }

    if (!hasPinSet) {
      requirePinFirst();
      return;
    }

    setPinRequest({
      title: 'Confirm phone number change',
      details: [{ label: 'New number', value: newPhone }],
      onConfirm: save,
    });
  };

  const handleSavePin = () => {
    if (newPin.length !== 4) return;
    setPageNotice('');
    setErrorMessage('');

    const save = async (currentPin) => {
      await updatePinApi(newPin, currentPin);
      setHasPinSet(true);
      setIsChangingPin(false);
      setNewPin('');
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    };

    if (!hasPinSet) {
      save().catch((err) =>
        setPageNotice(err?.response?.data?.message || 'Could not set your PIN.')
      );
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
      details: [
        { label: 'Bank', value: bank.bankName },
        { label: 'Account', value: `•••• ${bank.accountNumber.slice(-4)}` },
        { label: 'Name', value: bank.accountName },
      ],
      onConfirm: async (pin) => {
        const res = await addBankAccountApi({ ...bank, pin });
        setBankAccounts(res.data || res);
        setNewBank({ bankName: '', accountNumber: '', accountName: '' });
      },
    });
  };

  const handleRemoveBankAccount = async (id) => {
    try {
      const res = await removeBankAccountApi(id);
      setBankAccounts(res.data || res);
    } catch (err) {
      console.error('Failed to remove bank account:', err);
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
    <div className="max-w-4xl mx-auto font-sans text-slate-100 space-y-6 pb-12">
      {/* Header Card */}
      <div className="p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl backdrop-blur-xl shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Security Center</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Account & Security Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Manage your personal practitioner profile, transaction PIN, and settlement bank accounts.
            </p>
          </div>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Changes saved successfully.</span>
        </div>
      )}

      {pageNotice && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-medium"
        >
          {pageNotice}
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
        {[
          { id: 'personal', label: 'Personal Profile', icon: User },
          { id: 'security', label: 'Security & Access', icon: Lock },
          { id: 'payment', label: 'Settlement Accounts', icon: Wallet },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                  : 'bg-slate-900/60 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PERSONAL PROFILE */}
      {activeTab === 'personal' && (
        <form
          onSubmit={handleProfileSave}
          className="p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl space-y-6 backdrop-blur-xl shadow-2xl"
        >
          <div className="border-b border-slate-800/80 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Personal Identity Profile
              </h2>
              <p className="text-xs text-slate-400">
                Update your public name, contact details, and profile photo
              </p>
            </div>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {isSaving ? 'Updating...' : saveSuccess ? 'Saved Successfully!' : 'Save Account Changes'}
              </span>
            </button>
          </div>

          {/* AVATAR UPLOAD */}
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative group">
              <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-emerald-500/40 shadow-xl bg-slate-950 flex items-center justify-center font-bold text-xl text-emerald-400">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Practitioner Avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  profile.fullName.charAt(0) || 'L'
                )}
              </div>
              <label className="absolute bottom-1 right-1 p-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 hover:text-white cursor-pointer shadow-lg hover:bg-emerald-500 transition-all">
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handleAvatarChange}
                />
              </label>
            </div>
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="text-sm font-bold text-white">Practitioner Photo</h3>
              <p className="text-xs text-slate-400">Supports PNG, JPG or WEBP. Max size 5MB.</p>
              <p className="text-[11px] text-emerald-400 font-medium">
                Rendered on official conveyance audit logs
              </p>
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
      )}

      {/* TAB 2: SECURITY & ACCESS (Transaction PIN) */}
      {activeTab === 'security' && (
        <div className="p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl space-y-6 backdrop-blur-xl shadow-2xl">
          <div className="border-b border-slate-800/80 pb-4 flex items-center gap-2">
            <Key className="w-4 h-4 text-emerald-400" />
            <h2 className="text-lg font-bold text-white tracking-tight">
              Security & Access Control
            </h2>
          </div>

          <div className="p-5 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-white">Transaction PIN</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Used for authorizing withdrawals, phone number changes, and adding settlement bank accounts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsChangingPin(!isChangingPin)}
                className="px-4 py-2 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-xl hover:bg-emerald-500/20 transition-all shrink-0 cursor-pointer"
              >
                {hasPinSet ? 'Change PIN' : 'Set PIN'}
              </button>
            </div>

            {isChangingPin ? (
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="password"
                  maxLength={4}
                  placeholder="Enter 4-digit PIN"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  className="px-3 py-2 text-xs bg-slate-900 border border-slate-800 rounded-xl w-40 font-mono text-center text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={handleSavePin}
                  disabled={newPin.length !== 4}
                  className="px-4 py-2 text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 rounded-xl disabled:opacity-50 cursor-pointer"
                >
                  Save PIN
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 font-mono text-xs text-slate-400 pt-1">
                <span>PIN Status:</span>
                {hasPinSet ? (
                  <span className="flex items-center gap-1 text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-md">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Configured (••••)
                  </span>
                ) : (
                  <span className="text-slate-400 font-bold bg-slate-800 px-2.5 py-0.5 rounded-md">
                    Not Set
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SETTLEMENT ACCOUNTS */}
      {activeTab === 'payment' && (
        <div className="p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl space-y-6 backdrop-blur-xl shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
            <h2 className="text-lg font-bold text-white tracking-tight">Settlement Accounts</h2>
            <button
              type="button"
              onClick={() => setShowAddBankModal(true)}
              className="px-4 py-2 text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 rounded-xl flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Bank</span>
            </button>
          </div>

          {bankAccounts.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">
              No settlement bank accounts connected yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bankAccounts.map((acc) => (
                <div
                  key={acc._id}
                  className="p-4 bg-slate-950/80 border border-slate-800 rounded-2xl flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-bold text-white">{acc.bankName}</p>
                    <p className="text-xs font-mono font-bold text-emerald-400 mt-0.5">
                      {acc.accountNumber}
                    </p>
                    <p className="text-[10px] text-slate-400 uppercase mt-0.5">{acc.accountName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveBankAccount(acc._id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <TransactionPinModal
        open={!!pinRequest}
        onClose={() => setPinRequest(null)}
        {...pinRequest}
      />

      {/* Add Bank Account Modal */}
      {showAddBankModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h4 className="text-sm font-bold text-white">Add Settlement Bank</h4>
              <button
                type="button"
                onClick={() => setShowAddBankModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddBankAccount} className="space-y-3">
              <div>
                <label className="block text-[10px] font-mono uppercase font-bold text-slate-400 mb-1">
                  Bank Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. GTBank, Access Bank"
                  value={newBank.bankName}
                  onChange={(e) => setNewBank({ ...newBank, bankName: e.target.value })}
                  className="w-full px-3 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase font-bold text-slate-400 mb-1">
                  Account Number
                </label>
                <input
                  type="text"
                  required
                  placeholder="10 digit account number"
                  value={newBank.accountNumber}
                  onChange={(e) => setNewBank({ ...newBank, accountNumber: e.target.value })}
                  className="w-full px-3 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl font-mono text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase font-bold text-slate-400 mb-1">
                  Account Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Account owner full name"
                  value={newBank.accountName}
                  onChange={(e) => setNewBank({ ...newBank, accountName: e.target.value })}
                  className="w-full px-3 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddBankModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-400 border border-slate-800 rounded-xl hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 rounded-xl cursor-pointer"
                >
                  Save Bank Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AccountSecuritySettings;
