import React, { useState, useEffect } from 'react';
import {
  Building2,
  Users,
  Wrench,
  Search,
  Landmark,
  Eye,
  Lock,
  Layers,
  X,
  Edit3,
  Save,
  Snowflake,
  Ban,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Fingerprint,
  Receipt,
  Wallet,
  Award,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  BadgeCheck,
  Loader2
} from 'lucide-react';
// import {
//   getAllPartnersApi,
//   togglePartnerVerificationApi,
//   togglePartnerStatusApi
// } from '../../api/superbaseApi/superBaseAccessControl.api';
import {
  getAllSuperbasePartnersApi as getAllPartnersApi,
  toggleSuperbasePartnerVerificationApi as togglePartnerVerificationApi,
  toggleSuperbasePartnerStatusApi as togglePartnerStatusApi,
  updateSuperbasePartnerProfileApi,
} from '../../api/superbaseApi/superBaseHub.api';

export default function SuperBaseStaffPartners() {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [activeTab, setActiveTab] = useState('all');
  const [selectedTierFilter, setSelectedTierFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedPartnerModal, setSelectedPartnerModal] = useState(null);
  const [modalTab, setModalTab] = useState('personal');

  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({});

  const loadPartners = async () => {
    try {
      setLoading(true);
      setPageError('');
      const res = await getAllPartnersApi();
      const list = res.data?.partners || [];
      setPartners(list);
    } catch (err) {
      setPageError(err?.response?.data?.message || 'Could not load personnel directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPartners();
  }, []);

  const requiresVerification = (category) => category !== 'Agents';

  const getSectorBadge = (category) => {
    switch (category) {
      case 'Fieldwork':
        return { bg: 'bg-amber-100 text-amber-900 border-amber-300', label: 'FIELDWORK', icon: Wrench };
      case 'Construction Firm':
        return { bg: 'bg-blue-100 text-blue-900 border-blue-300', label: 'CONSTRUCTION', icon: Building2 };
      case 'Agents':
        return { bg: 'bg-purple-100 text-purple-900 border-purple-300', label: 'AGENT', icon: Users };
      case 'Legal':
        return { bg: 'bg-emerald-100 text-emerald-900 border-emerald-300', label: 'LEGAL', icon: Landmark };
      default:
        return { bg: 'bg-slate-100 text-slate-800 border-slate-300', label: (category || '').toUpperCase(), icon: Layers };
    }
  };

  const handleToggleVerification = async (partner) => {
    if (!requiresVerification(partner.partnerCategory)) return;
    const nextVerified = !partner.isVerified;

    try {
      await togglePartnerVerificationApi(partner.partnerCategory, partner.id, nextVerified);
      setPartners(prev => prev.map(p => {
        if (p.id === partner.id) {
          const updated = { ...p, isVerified: nextVerified };
          if (selectedPartnerModal?.id === partner.id) setSelectedPartnerModal(updated);
          return updated;
        }
        return p;
      }));
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to update verification status');
    }
  };

  const handleToggleFreeze = async (partner) => {
    const nextStatus = partner.accountStatus === 'FROZEN' ? 'ACTIVE' : 'FROZEN';
    try {
      await togglePartnerStatusApi(partner.partnerCategory, partner.id, nextStatus);
      setPartners(prev => prev.map(p => {
        if (p.id === partner.id) {
          const updated = { ...p, accountStatus: nextStatus };
          if (selectedPartnerModal?.id === partner.id) setSelectedPartnerModal(updated);
          return updated;
        }
        return p;
      }));
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to update status');
    }
  };

  const handleToggleSuspend = async (partner) => {
    const nextStatus = partner.accountStatus === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    try {
      await togglePartnerStatusApi(partner.partnerCategory, partner.id, nextStatus);
      setPartners(prev => prev.map(p => {
        if (p.id === partner.id) {
          const updated = { ...p, accountStatus: nextStatus };
          if (selectedPartnerModal?.id === partner.id) setSelectedPartnerModal(updated);
          return updated;
        }
        return p;
      }));
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to update status');
    }
  };

  const handleStartEditing = () => {
    setEditFormData({
      partnerName: selectedPartnerModal.partnerName,
      leadRepresentative: selectedPartnerModal.leadRepresentative,
      email: selectedPartnerModal.email,
      phone: selectedPartnerModal.phone,
      primaryLocation: selectedPartnerModal.primaryLocation,
      bio: selectedPartnerModal.bio
    });
    setIsEditing(true);
  };

  const handleSaveProfile = () => {
    setPartners(prev => prev.map(p => {
      if (p.id === selectedPartnerModal.id) {
        const updated = { ...p, ...editFormData };
        setSelectedPartnerModal(updated);
        return updated;
      }
      return p;
    }));
    setIsEditing(false);
  };

  const grandMetrics = {
    totalPartners: partners.length,
    verifiedCount: partners.filter(p => requiresVerification(p.partnerCategory) && p.isVerified).length,
    totalPaidOverall: partners.reduce((acc, p) => acc + (p.financials?.totalAmountPaid || 0), 0),
    totalWalletAvailable: partners.reduce((acc, p) => acc + (p.financials?.availableWalletBalance || 0), 0),
    totalPendingWork: partners.reduce((acc, p) => acc + (p.financials?.pendingWorkBalance || 0), 0)
  };

  const filteredPartners = partners.filter(p => {
    const matchesTab = 
      activeTab === 'all' ? true :
      activeTab === 'fieldwork' ? p.partnerCategory === 'Fieldwork' :
      activeTab === 'construction' ? p.partnerCategory === 'Construction Firm' :
      activeTab === 'agents' ? p.partnerCategory === 'Agents' :
      activeTab === 'legal' ? p.partnerCategory === 'Legal' : true;

    const matchesTier =
      selectedTierFilter === 'ALL' ||
      (selectedTierFilter === 'TIER 2' && (p.kyc?.tier || '').includes('TIER 2')) ||
      (selectedTierFilter === 'TIER 1' && (p.kyc?.tier || '').includes('TIER 1'));

    const query = searchQuery.toLowerCase();
    const matchesSearch =
      (p.partnerName || '').toLowerCase().includes(query) ||
      (p.leadRepresentative || '').toLowerCase().includes(query) ||
      (p.email || '').toLowerCase().includes(query) ||
      (p.id || '').toString().toLowerCase().includes(query) ||
      (p.licenseOrId || '').toLowerCase().includes(query);

    return matchesTab && matchesTier && matchesSearch;
  });

  if (loading) {
    return (
      <div className="py-24 flex justify-center items-center">
        <Loader2 className="w-8 h-8 text-slate-800 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16 max-w-7xl mx-auto font-sans p-4 text-slate-900">
      
      {/* 1. DIRECTORY HEADER & OVERALL METRICS */}
      <div className="bg-slate-900 p-6 sm:p-8 rounded-3xl text-white shadow-2xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-mono font-bold mb-3 border border-amber-500/30">
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span>Registered Personnel Directory</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Super Base Staff Partners</h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Centralized register of Construction, Agent, Legal, and Fieldwork partners. Verify assigned legal/field partners, update details, monitor balances, and manage account statuses.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
            <div className="px-3 py-2 text-center">
              <p className="text-[10px] font-mono text-slate-400 uppercase">Total Personnel</p>
              <p className="text-lg font-black font-mono text-white mt-0.5">{grandMetrics.totalPartners}</p>
            </div>
            <div className="px-3 py-2 text-center border-l border-slate-800">
              <p className="text-[10px] font-mono text-slate-400 uppercase">Assigned Verified</p>
              <p className="text-lg font-black font-mono text-emerald-400 mt-0.5">{grandMetrics.verifiedCount}</p>
            </div>
            <div className="px-3 py-2 text-center border-l border-slate-800">
              <p className="text-[10px] font-mono text-slate-400 uppercase">Available Wallet</p>
              <p className="text-lg font-black font-mono text-amber-400 mt-0.5">₦{(grandMetrics.totalWalletAvailable / 1000000).toFixed(2)}M</p>
            </div>
            <div className="px-3 py-2 text-center border-l border-slate-800">
              <p className="text-[10px] font-mono text-slate-400 uppercase">Pending Work</p>
              <p className="text-lg font-black font-mono text-purple-400 mt-0.5">₦{(grandMetrics.totalPendingWork / 1000000).toFixed(2)}M</p>
            </div>
          </div>
        </div>
      </div>

      {pageError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{pageError}</span>
          <button onClick={loadPartners} className="underline font-bold">Retry</button>
        </div>
      )}

      {/* 2. CATEGORY TABS & SEARCH CONTROLS */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
          {[
            { id: 'all', label: 'All Personnel' },
            { id: 'fieldwork', label: 'Fieldwork' },
            { id: 'construction', label: 'Construction' },
            { id: 'agents', label: 'Listing Agents' },
            { id: 'legal', label: 'Legal Counsel' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search partner, ID, rep, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-slate-900 shadow-xs"
            />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {['ALL', 'TIER 2', 'TIER 1'].map((tier) => (
              <button
                key={tier}
                onClick={() => setSelectedTierFilter(tier)}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all ${
                  selectedTierFilter === tier
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. PARTNERS ACCOUNTS TABLE */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-900 text-white font-mono text-[11px] uppercase tracking-wider">
                <th className="p-4">Partner Entity & Sector</th>
                <th className="p-4">Assignment Verification</th>
                <th className="p-4">Account Status</th>
                <th className="p-4">Total Amount Paid</th>
                <th className="p-4">Available Wallet</th>
                <th className="p-4 text-center">Admin Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPartners.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500 font-medium">
                    No registered partner accounts found matching the search criteria.
                  </td>
                </tr>
              ) : (
                filteredPartners.map((p) => {
                  const sector = getSectorBadge(p.partnerCategory);
                  const SectorIcon = sector.icon;
                  const needsVerification = requiresVerification(p.partnerCategory);

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl text-xs font-black flex items-center justify-center shrink-0 border ${sector.bg}`}>
                            <SectorIcon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-extrabold text-slate-900">{p.partnerName}</p>
                              <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-extrabold border ${sector.bg}`}>
                                {sector.label}
                              </span>
                            </div>
                            <p className="text-[10px] font-mono text-slate-400">{p.leadRepresentative} • {p.licenseOrId}</p>
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        {needsVerification ? (
                          <div className="flex items-center gap-2">
                            <span className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold border inline-flex items-center gap-1 ${
                              p.isVerified
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : 'bg-rose-50 text-rose-800 border-rose-300'
                            }`}>
                              {p.isVerified ? (
                                <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                              )}
                              {p.isVerified ? 'VERIFIED' : 'UNVERIFIED'}
                            </span>
                            
                            <button
                              onClick={() => handleToggleVerification(p)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                                p.isVerified
                                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-300'
                                  : 'bg-emerald-600 text-white hover:bg-emerald-500 border-emerald-600 shadow-xs'
                              }`}
                            >
                              {p.isVerified ? 'Unverify' : 'Mark Verified'}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] font-mono text-slate-400 italic">Self-Listing (N/A)</span>
                        )}
                      </td>

                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold border ${
                          p.accountStatus === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : p.accountStatus === 'FROZEN'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}>
                          {p.accountStatus}
                        </span>
                      </td>

                      <td className="p-4 font-mono font-black text-slate-900 text-sm">
                        ₦{(p.financials?.totalAmountPaid || 0).toLocaleString()}
                      </td>

                      <td className="p-4 font-mono font-bold text-emerald-600 text-sm">
                        ₦{(p.financials?.availableWalletBalance || 0).toLocaleString()}
                      </td>

                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedPartnerModal(p);
                              setIsEditing(false);
                              setModalTab('personal');
                            }}
                            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs inline-flex items-center gap-1.5 shadow-xs transition-all"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Profile</span>
                          </button>

                          <button
                            onClick={() => handleToggleFreeze(p)}
                            className={`p-1.5 rounded-lg border transition-all ${
                              p.accountStatus === 'FROZEN'
                                ? 'bg-sky-100 border-sky-300 text-sky-800'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-sky-50'
                            }`}
                            title={p.accountStatus === 'FROZEN' ? "Unfreeze Account" : "Freeze Account"}
                          >
                            <Snowflake className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleToggleSuspend(p)}
                            className={`p-1.5 rounded-lg border transition-all ${
                              p.accountStatus === 'SUSPENDED'
                                ? 'bg-rose-100 border-rose-300 text-rose-800'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-rose-50'
                            }`}
                            title={p.accountStatus === 'SUSPENDED' ? "Reactivate Account" : "Suspend Account"}
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. FULL PARTNER ACCOUNT PROFILE MODAL */}
      {selectedPartnerModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full my-8 p-6 sm:p-8 relative shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            
            <button
              onClick={() => setSelectedPartnerModal(null)}
              className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
              <div className="flex items-center gap-4">
                <div className={`w-16 h-16 rounded-2xl text-2xl font-black flex items-center justify-center border-2 shadow-md ${
                  getSectorBadge(selectedPartnerModal.partnerCategory).bg
                }`}>
                  {selectedPartnerModal.partnerName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-extrabold text-slate-900">{selectedPartnerModal.partnerName}</h2>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                      getSectorBadge(selectedPartnerModal.partnerCategory).bg
                    }`}>
                      {getSectorBadge(selectedPartnerModal.partnerCategory).label}
                    </span>
                    {requiresVerification(selectedPartnerModal.partnerCategory) && (
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                        selectedPartnerModal.isVerified
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-rose-50 text-rose-800 border-rose-300'
                      }`}>
                        {selectedPartnerModal.isVerified ? 'VERIFIED' : 'UNVERIFIED'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">{selectedPartnerModal.id} • {selectedPartnerModal.partnerCategory} Account</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-200">
                {requiresVerification(selectedPartnerModal.partnerCategory) && (
                  <button
                    onClick={() => handleToggleVerification(selectedPartnerModal)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                      selectedPartnerModal.isVerified
                        ? 'bg-slate-200 text-slate-800 border-slate-300 hover:bg-slate-300'
                        : 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-500'
                    }`}
                  >
                    <BadgeCheck className="w-3.5 h-3.5" />
                    {selectedPartnerModal.isVerified ? 'Revoke Verification' : 'Set as Verified'}
                  </button>
                )}

                <button
                  onClick={() => handleToggleFreeze(selectedPartnerModal)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                    selectedPartnerModal.accountStatus === 'FROZEN'
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-white text-sky-700 border-sky-200 hover:bg-sky-50'
                  }`}
                >
                  <Snowflake className="w-3.5 h-3.5" />
                  {selectedPartnerModal.accountStatus === 'FROZEN' ? 'Unfreeze' : 'Freeze'}
                </button>

                <button
                  onClick={() => handleToggleSuspend(selectedPartnerModal)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                    selectedPartnerModal.accountStatus === 'SUSPENDED'
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5" />
                  {selectedPartnerModal.accountStatus === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-1">
              {[
                { id: 'personal', label: 'Partner Info & Contact', icon: Users },
                { id: 'financials', label: 'Financials & Wallet Log', icon: Wallet },
                { id: 'credentials', label: 'Qualifications & Docs', icon: Award },
                { id: 'security', label: 'Security & Active Sessions', icon: Lock }
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = modalTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setModalTab(tab.id)}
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

            {modalTab === 'personal' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-sm">Partner Account Profile</h3>
                  {!isEditing ? (
                    <button
                      onClick={handleStartEditing}
                      className="px-3 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit Profile Details
                    </button>
                  ) : (
                    <button
                      onClick={handleSaveProfile}
                      className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" /> Save Changes
                    </button>
                  )}
                </div>

                {!isEditing ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4 bg-slate-50 p-5 rounded-2xl border border-slate-200 text-xs">
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase block">Registered Entity Name</label>
                        <p className="font-bold text-slate-800 text-sm mt-0.5">{selectedPartnerModal.partnerName}</p>
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase block">Lead Representative</label>
                        <p className="font-bold text-slate-800 text-sm mt-0.5">{selectedPartnerModal.leadRepresentative}</p>
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase block">Email Address</label>
                        <p className="font-bold text-slate-800 text-sm mt-0.5 flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {selectedPartnerModal.email}
                        </p>
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase block">Phone Number</label>
                        <p className="font-bold text-slate-800 text-sm mt-0.5 font-mono flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {selectedPartnerModal.phone}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4 bg-slate-50 p-5 rounded-2xl border border-slate-200 text-xs">
                      <h4 className="font-bold text-slate-900 border-b border-slate-200 pb-2">Verification & Category Compliance</h4>
                      <div className="space-y-3">
                        {requiresVerification(selectedPartnerModal.partnerCategory) ? (
                          <div className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl">
                            <span className="font-bold text-slate-700">Assignment Pool Status</span>
                            <span className={`px-2.5 py-0.5 font-mono font-bold text-[10px] rounded border ${
                              selectedPartnerModal.isVerified
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : 'bg-rose-50 text-rose-800 border-rose-300'
                            }`}>
                              {selectedPartnerModal.isVerified ? 'APPROVED FOR ASSIGNMENT' : 'PENDING VERIFICATION'}
                            </span>
                          </div>
                        ) : (
                          <div className="p-3 bg-white border border-slate-200 rounded-xl text-slate-500 italic">
                            Listing Agents register directly and manage self-listed properties.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Partner Entity Name</label>
                        <input
                          type="text"
                          value={editFormData.partnerName}
                          onChange={(e) => setEditFormData({ ...editFormData, partnerName: e.target.value })}
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Lead Representative</label>
                        <input
                          type="text"
                          value={editFormData.leadRepresentative}
                          onChange={(e) => setEditFormData({ ...editFormData, leadRepresentative: e.target.value })}
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {modalTab === 'financials' && (
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-slate-900 text-white rounded-2xl flex justify-between items-center">
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Available Wallet Balance</span>
                    <p className="text-lg font-mono font-bold text-emerald-400">₦{(selectedPartnerModal.financials?.availableWalletBalance || 0).toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Total Paid</span>
                    <p className="text-lg font-mono font-bold text-white">₦{(selectedPartnerModal.financials?.totalAmountPaid || 0).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            )}

            {modalTab === 'credentials' && (
              <div className="space-y-4 text-xs">
                <h4 className="font-bold text-slate-900">Trade Qualifications</h4>
                <div className="flex flex-wrap gap-2">
                  {(selectedPartnerModal.credentials?.tradeQualifications || []).map((qual, idx) => (
                    <span key={idx} className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg font-bold">
                      {qual}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {modalTab === 'security' && (
              <div className="space-y-4 text-xs">
                <h4 className="font-bold text-slate-900">Security Configuration</h4>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl font-mono">
                  2FA Status: {selectedPartnerModal.security?.twoFactorEnabled ? 'ACTIVE' : 'INACTIVE'}
                </div>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}