import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Award, 
  FileCheck2, 
  Building2, 
  UserCheck, 
  CheckCircle2, 
  Loader2,
  AlertCircle
} from 'lucide-react';
import { getLegalProfileApi, updateFirmIdentityApi } from '../../api/legal/legalProfile.api';

export function FirmIdentitySCNSettings() {
  const [firmDetails, setFirmDetails] = useState({
    firmName: '',
    cacNumber: '',
    leadCounsel: '',
    scnNumber: '',
    barAssociationNo: '',
  });

  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        setLoading(true);
        const res = await getLegalProfileApi();
        if (isMounted && res.data?.profile) {
          const p = res.data.profile;
          setFirmDetails({
            firmName: p.firmName || '',
            cacNumber: p.cacNumber || '',
            leadCounsel: p.leadCounsel || p.fullName || '',
            scnNumber: p.scnNumber || '',
            barAssociationNo: p.barAssociationNo || '',
          });
        }
      } catch (err) {
        if (isMounted) setErrorMessage(err?.response?.data?.message || 'Could not load profile details.');
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    setErrorMessage('');
    try {
      await updateFirmIdentityApi(firmDetails);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setErrorMessage(err?.response?.data?.message || 'Failed to save changes.');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
        <span>Loading firm credentials...</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto font-sans text-slate-100">
      <form onSubmit={handleSave} className="p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl space-y-6 shadow-2xl backdrop-blur-xl relative overflow-hidden">
        
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 rounded-full blur-3xl pointer-events-none bg-emerald-500/10" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Firm Profile Active</span>
              </span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Firm Identity & Legal Credentials</h2>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              Official legal registration credentials used to authenticate title conveyances and deed executions.
            </p>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50 shrink-0 flex items-center gap-2"
          >
            {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isSaving ? 'Updating...' : saveSuccess ? 'Saved!' : 'Save Firm Profile'}</span>
          </button>
        </div>

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 flex items-start gap-3.5">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0 mt-0.5">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="flex-1 text-xs">
            <p className="font-bold text-white">Editable Firm Profile</p>
            <p className="text-slate-400 mt-0.5 leading-relaxed">
              All firm credentials, legal enrollment references, and registration numbers can be updated directly as needed.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-emerald-400" />
                Registered Law Firm Name
              </span>
            </label>
            <input
              type="text"
              value={firmDetails.firmName}
              onChange={(e) => setFirmDetails({ ...firmDetails, firmName: e.target.value })}
              className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-white focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 focus:outline-none transition-all"
              placeholder="Enter official law firm name"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <UserCheck className="w-3.5 h-3.5 text-teal-400" />
                Principal Partner / Lead Counsel
              </span>
            </label>
            <input
              type="text"
              value={firmDetails.leadCounsel}
              onChange={(e) => setFirmDetails({ ...firmDetails, leadCounsel: e.target.value })}
              className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-white focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 focus:outline-none transition-all"
              placeholder="Enter principal attorney name"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <FileCheck2 className="w-3.5 h-3.5 text-emerald-400" />
                CAC / Corporate Reg. Number
              </span>
            </label>
            <input
              type="text"
              value={firmDetails.cacNumber}
              onChange={(e) => setFirmDetails({ ...firmDetails, cacNumber: e.target.value })}
              className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-xs font-mono text-white focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 focus:outline-none transition-all"
              placeholder="e.g. RC-1489201"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Award className="w-3.5 h-3.5 text-emerald-400" />
                Supreme Court Number (SCN)
              </span>
            </label>
            <input
              type="text"
              value={firmDetails.scnNumber}
              onChange={(e) => setFirmDetails({ ...firmDetails, scnNumber: e.target.value })}
              className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-xs font-mono font-bold tracking-wider text-emerald-400 focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 focus:outline-none transition-all"
              placeholder="e.g. SCN048291"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                Bar Practicing License / Enrollment Reference
              </span>
            </label>
            <input
              type="text"
              value={firmDetails.barAssociationNo}
              onChange={(e) => setFirmDetails({ ...firmDetails, barAssociationNo: e.target.value })}
              className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-xs font-mono text-white focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 focus:outline-none transition-all"
              placeholder="e.g. NBA/IKJ/2018/042"
            />
          </div>

        </div>
      </form>
    </div>
  );
}

export default FirmIdentitySCNSettings;