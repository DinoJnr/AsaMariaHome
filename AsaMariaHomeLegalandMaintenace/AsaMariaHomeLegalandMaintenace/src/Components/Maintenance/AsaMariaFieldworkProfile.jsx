import React, { useState, useEffect } from 'react';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';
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
  User,
  Wallet,
  X,
} from 'lucide-react';
import {
  getWorkerPortalOverviewApi,
  workerUpdateProfileApi,
} from '../../api/maintenance/maintenance.api';
import {
  updatePinApi,
  addBankAccountApi,
  removeBankAccountApi,
} from '../../api/maintenance/maintenanceProfile.api';

export function AsaMariaFieldworkProfile() {
  const [activeTab, setActiveTab] = useState('personal');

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

        const pinExists = Boolean(
          w.hasPin ||
            w.isPinSet ||
            w.hasTransactionPin ||
            w.transactionPin ||
            w.pin
        );
        setHasPinSet(pinExists);

        if (Array.isArray(w.bankAccounts) && w.bankAccounts.length > 0) {
          setBankAccounts(w.bankAccounts);
        } else if (w.bankName && w.accountNumber) {
          setBankAccounts([
            {
              _id: 'primary-wallet-bank',
              bankName: w.bankName,
              accountNumber: w.accountNumber,
              accountName: w.accountName || w.name || '',
            },
          ]);
        }
      } catch (err) {
        console.error('Failed to load worker profile:', err);
      }
    };

    loadProfile();
  }, []);

  const requirePinFirst = () => {
    setShowAddBankModal(false);
    setActiveTab('security');
    setPageNotice('Set your transaction PIN first. You need it to add a settlement bank account.');
  };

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

  const handleSavePin = () => {
    if (newPin.length !== 4) return;
    setPageNotice('');

    const save = async (currentPin) => {
      await updatePinApi(newPin, currentPin);
      setHasPinSet(true);
      setIsChangingPin(false);
      setNewPin('');
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    };

    if (!hasPinSet) {
      save().catch((err) =>
        setPageNotice(err.response?.data?.message || 'Could not set your PIN.')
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

  return (
    <div className="space-y-6 animate-fadeIn pb-16 text-slate-100 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Artisan Profile & Skill Credentials
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage company details, multi-skill certifications, security PIN, and settlement accounts.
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
          <span>Changes saved successfully.</span>
        </div>
      )}

      {pageNotice && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-medium text-amber-300"
        >
          {pageNotice}
        </div>
      )}

      {/* Profile Header Card */}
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
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-amber-500 text-slate-950 shadow-lg'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PERSONAL PROFILE (All existing Artisan sections preserved) */}
      {activeTab === 'personal' && (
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

          <div className="flex justify-end pt-2">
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
      )}

      {/* TAB 2: SECURITY & ACCESS (Transaction PIN) */}
      {activeTab === 'security' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Key className="w-4 h-4 text-amber-400" />
            <h3 className="text-base font-bold text-white">Security & Access Control</h3>
          </div>

          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-white">Transaction PIN</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Used for authorizing withdrawals, wallet releases, and adding settlement bank accounts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsChangingPin(!isChangingPin)}
                className="px-3.5 py-2 text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-xl hover:bg-amber-500/20 transition-all shrink-0"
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
                  className="px-3 py-2 text-xs bg-slate-900 border border-slate-800 rounded-xl w-40 font-mono text-center text-white focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={handleSavePin}
                  disabled={newPin.length !== 4}
                  className="px-4 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl disabled:opacity-50"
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
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <h3 className="text-base font-bold text-white">Settlement Accounts</h3>
            <button
              type="button"
              onClick={() => setShowAddBankModal(true)}
              className="px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl flex items-center gap-1.5 shadow-lg transition-all"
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
                  className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-bold text-white">{acc.bankName}</p>
                    <p className="text-xs font-mono font-bold text-amber-400 mt-0.5">
                      {acc.accountNumber}
                    </p>
                    <p className="text-[10px] text-slate-400 uppercase mt-0.5">{acc.accountName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveBankAccount(acc._id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg transition-colors"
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
                className="text-slate-400 hover:text-white"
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
                  className="w-full px-3 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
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
                  className="w-full px-3 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl font-mono text-white focus:outline-none focus:border-amber-500"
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
                  className="w-full px-3 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddBankModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-400 border border-slate-800 rounded-xl hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl"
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
