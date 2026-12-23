import React, { useState, useEffect, useRef } from 'react';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';
import { 
  User, Mail, Phone, MapPin, ShieldCheck, Camera, Lock, Bell, Key, 
  Edit2, Save, Wallet, Eye, EyeOff, Trash2, Plus, Loader2, X, CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BASE_URL } from '../../api/config';
import {
  fetchUserProfileApi,
  updateProfileApi,
  updatePinApi,
  addBankAccountApi,
  removeBankAccountApi,
  updateNotificationsApi
} from '../../api/users/userProfileApi';

const getAvatarUrl = (avatarPath) => {
  if (!avatarPath) return null;
  if (avatarPath.startsWith('http') || avatarPath.startsWith('data:')) {
    return avatarPath;
  }
  return `${BASE_URL}${avatarPath.startsWith('/') ? '' : '/'}${avatarPath}`;
};

export function AsaMariaUserProfilePage() {
  const { updateUser } = useAuth();
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('personal');
  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    bio: '',
    avatar: '',
  });

  const [bankAccounts, setBankAccounts] = useState([]);
  const [notifications, setNotifications] = useState({
    emailAlerts: true,
    smsAlerts: false,
    escrowUpdates: true,
    securityAlerts: true,
  });

  // Security & Pin States
  const savedPhone = useRef('');
  const [pinRequest, setPinRequest] = useState(null);
  const [pageNotice, setPageNotice] = useState('');
  const [hasPinSet, setHasPinSet] = useState(false); // Rely on boolean flag for hashed PINs
  const [isChangingPin, setIsChangingPin] = useState(false);
  const [newPin, setNewPin] = useState('');

  // Bank Modal State
  const [showAddBankModal, setShowAddBankModal] = useState(false);
  const [newBank, setNewBank] = useState({ bankName: '', accountNumber: '', accountName: '' });

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      const res = await fetchUserProfileApi();
      const userData = res.data || res;

      setFormData({
        name: userData.name || '',
        email: userData.email || '',
        phone: userData.phone || '',
        address: userData.address || '',
        bio: userData.bio || '',
        avatar: userData.avatar || '',
      });

      // Check for boolean flags or existing non-empty PIN hashes
      const pinExists = Boolean(
        userData.hasPin || 
        userData.isPinSet || 
        userData.hasTransactionPin || 
        userData.transactionPin || 
        userData.pin
      );

      setHasPinSet(pinExists);
      savedPhone.current = userData.phone || '';

      if (updateUser) {
        updateUser(userData);
      }

      setBankAccounts(userData.bankAccounts || []);
      if (userData.notifications) {
        setNotifications(userData.notifications);
      }
    } catch (error) {
      console.error('Failed to load user profile:', error);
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
      const res = await updateProfileApi({ ...formData, phone: savedPhone.current }, file);
      const updatedUser = res.data || res;
      setFormData((prev) => ({ ...prev, avatar: updatedUser.avatar }));

      if (updateUser) {
        updateUser({ avatar: updatedUser.avatar });
      }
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
      const res = await updateProfileApi(phoneChanged ? { ...formData, phone: newPhone, pin } : formData);
      const updatedUser = res.data || res;
      setFormData((prev) => ({ ...prev, ...updatedUser }));
      savedPhone.current = updatedUser.phone || savedPhone.current;
      if (updateUser) updateUser(updatedUser);
      setIsEditing(false);
    };

    if (!phoneChanged) {
      save().catch((err) => setPageNotice(err.response?.data?.message || 'Could not save your profile.'));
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

    const save = async (currentPin) => {
      await updatePinApi(newPin, currentPin);
      setHasPinSet(true);
      setIsChangingPin(false);
      setNewPin('');
    };

    if (!hasPinSet) {
      save().catch((err) => setPageNotice(err.response?.data?.message || 'Could not set your PIN.'));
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

  const handleToggleNotification = async (key) => {
    const updated = { ...notifications, [key]: !notifications[key] };
    setNotifications(updated);
    try {
      await updateNotificationsApi(updated);
    } catch (err) {
      console.error('Failed to update notifications:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
        <p className="text-xs font-semibold text-slate-500">Loading profile data from server...</p>
      </div>
    );
  }

  const avatarUrl = getAvatarUrl(formData.avatar);

  return (
    <div className="max-w-5xl mx-auto space-y-6 font-sans pb-16">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleAvatarChange}
        accept="image/*"
        className="hidden"
      />

      {/* Header Card */}
      <div className="relative bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
        <div className="h-32 sm:h-40 bg-gradient-to-r from-brand-800 via-brand-600 to-emerald-700 relative" />

        <div className="px-6 pb-6 pt-0 relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 -mt-16 sm:-mt-20">
            <div className="relative group">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-brand-600 text-white font-bold text-4xl flex items-center justify-center border-4 border-white shadow-md overflow-hidden">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  formData.name?.charAt(0) || 'U'
                )}
              </div>
              <button 
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-1 right-1 p-2 bg-slate-900/80 hover:bg-slate-900 text-white rounded-xl shadow-lg backdrop-blur-sm transition-all hover:scale-105"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center sm:text-left space-y-1">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h1 className="text-2xl font-bold text-slate-900">{formData.name}</h1>
                <ShieldCheck className="w-5 h-5 text-emerald-500 fill-emerald-100" />
              </div>
              <p className="text-xs font-mono text-slate-500">{formData.email}</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-all flex items-center gap-2"
            >
              {isEditing ? <Save className="w-3.5 h-3.5" /> : <Edit2 className="w-3.5 h-3.5" />}
              {isEditing ? 'Save Profile' : 'Edit Profile'}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs Header */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-1 overflow-x-auto">
        {[
          { id: 'personal', label: 'Personal Profile', icon: User },
          { id: 'security', label: 'Security & Access', icon: Lock },
          { id: 'payment', label: 'Settlement Accounts', icon: Wallet },
          { id: 'preferences', label: 'Notifications', icon: Bell },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Personal Info Tab */}
      {activeTab === 'personal' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  name="email"
                  disabled
                  value={formData.email}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 text-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  name="address"
                  disabled={!isEditing}
                  value={formData.address}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl disabled:bg-slate-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bio</label>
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
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-brand-600 rounded-xl"
                >
                  Save Changes
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      {/* Security & Access Tab */}
      {activeTab === 'security' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Security & Access Control</h3>

          {/* Escrow Transaction PIN */}
          <div className="p-4 border border-slate-200 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-900">Escrow Transaction PIN</p>
                <p className="text-[11px] text-slate-500">Used for authorizing wallet releases and transactions.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsChangingPin(!isChangingPin)}
                className="px-3 py-1.5 text-xs font-semibold text-brand-600 bg-brand-50 rounded-xl hover:bg-brand-100"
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
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl w-36 font-mono text-center"
                />
                <button
                  type="button"
                  onClick={handleSavePin}
                  disabled={newPin.length !== 4}
                  className="px-3 py-1.5 text-xs font-semibold bg-brand-600 text-white rounded-xl disabled:opacity-50"
                >
                  Save PIN
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 font-mono text-xs text-slate-600">
                <span>PIN Status:</span>
                {hasPinSet ? (
                  <span className="flex items-center gap-1 text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Configured (••••)
                  </span>
                ) : (
                  <span className="text-slate-400 font-semibold bg-slate-100 px-2 py-0.5 rounded-md">
                    Not Set
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Settlement Accounts Tab */}
      {activeTab === 'payment' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-slate-900">Settlement Accounts</h3>
            <button 
              type="button"
              onClick={() => setShowAddBankModal(true)}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-brand-600 rounded-xl flex items-center gap-1.5 hover:bg-brand-700"
            >
              <Plus className="w-4 h-4" />
              <span>Add Bank</span>
            </button>
          </div>

          {bankAccounts.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">No settlement bank accounts connected yet.</p>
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

      {/* Notifications Preferences Tab */}
      {activeTab === 'preferences' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Notifications</h3>
          {Object.entries(notifications).map(([key, value]) => (
            <div key={key} className="flex items-center justify-between py-2.5 border-b border-slate-50">
              <span className="text-xs font-semibold capitalize text-slate-800">
                {key.replace(/([A-Z])/g, ' $1')}
              </span>
              <button
                type="button"
                onClick={() => handleToggleNotification(key)}
                className={`w-11 h-6 rounded-full relative transition-colors duration-200 ease-in-out ${
                  value ? 'bg-brand-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform duration-200 ease-in-out ${
                    value ? 'transform translate-x-6' : 'transform translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      )}

      {pageNotice && (
        <p role="alert" className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
          {pageNotice}
        </p>
      )}

      <TransactionPinModal open={!!pinRequest} onClose={() => setPinRequest(null)} {...pinRequest} />

      {/* Add Bank Account Modal */}
      {showAddBankModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-xl border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-bold text-slate-900">Add Settlement Bank</h4>
              <button 
                type="button"
                onClick={() => setShowAddBankModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddBankAccount} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. GTBank, Access Bank"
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
                  className="px-4 py-2 text-xs font-semibold text-white bg-brand-600 rounded-xl"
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