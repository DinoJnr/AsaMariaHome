import React, { useState, useEffect } from 'react';
import {
  HardHat,
  Send,
  Paperclip,
  CheckCircle2,
  Building2,
  DollarSign,
  User,
  MapPin,
  FileText,
  TrendingUp,
  Mail,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import {
  getPartnerWorkspaceProjectsApi,
  postPartnerSiteUpdateApi,
} from '../../api/buildConsultingApi/buildConsulting.api';

export function AsaMariaActiveConstruction() {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [activeTab, setActiveTab] = useState('UPDATES');
  const [loading, setLoading] = useState(true);

  const [mailSubject, setMailSubject] = useState('');
  const [mailPhase, setMailPhase] = useState('Foundation & Substructure');
  const [mailProgressInc, setMailProgressInc] = useState(10);
  const [mailBody, setMailBody] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [sendSuccessAlert, setSendSuccessAlert] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await getPartnerWorkspaceProjectsApi();
        const all = res?.data?.projects || [];
        const activeOnes = all.filter(
          (p) =>
            p.assignedPartner &&
            ['Accepted', 'Under Construction', 'Completed'].includes(p.status)
        );
        setProjects(activeOnes);
        if (activeOnes.length > 0) {
          setSelectedProjectId(activeOnes[0]._id);
          setMailPhase(activeOnes[0].currentPhase || 'Foundation & Substructure');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const currentProject =
    projects.find((p) => p._id === selectedProjectId) || projects[0] || null;

  const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(amount || 0);

  if (loading) {
    return (
      <div className="p-16 text-center text-slate-400 flex items-center justify-center gap-2 text-xs font-mono">
        <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
        <span>Loading active construction sites...</span>
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="p-16 text-center bg-slate-900 border border-slate-800 rounded-3xl text-slate-300 text-xs font-mono">
        No active construction sites yet. Accept an awarded contract first.
      </div>
    );
  }

  const tierKey = currentProject.selectedTier || 'medium';
  const directCost = Number(
    currentProject.tiers?.[tierKey]?.directCost || currentProject.evaluatedBudget || 0
  );
  const feeRate = (Number(currentProject.serviceChargePercent) || 12.5) / 100;
  const totalContract = directCost * (1 + feeRate);
  const firmShare = totalContract * 0.1;
  const asaMariaShare = totalContract * 0.025;
  const netConstructionBudget = totalContract * 0.875;

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files || []);
    setAttachments((prev) => [...prev, ...files.map((f) => f.name)]);
  };

  const handleSendProgressReport = async (e) => {
    e.preventDefault();
    if (!mailSubject || !mailBody) return;

    try {
      const res = await postPartnerSiteUpdateApi(currentProject._id, {
        subject: mailSubject,
        phase: mailPhase,
        progressIncrease: Number(mailProgressInc),
        message: mailBody,
        attachments,
      });

      setProjects((prev) =>
        prev.map((p) => (p._id === currentProject._id ? res.data : p))
      );
      setMailSubject('');
      setMailBody('');
      setAttachments([]);
      setSendSuccessAlert(true);
      setTimeout(() => setSendSuccessAlert(false), 4000);
      setActiveTab('UPDATES');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to dispatch progress update.');
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <HardHat className="w-4 h-4 text-amber-400" />
            <span>Active Construction & Progress Reporting Center</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Active Construction Projects</h1>
          <p className="text-xs text-slate-300 mt-1">
            Broadcast verified site progress reports directly to the client's Milestone Tracker & AsaMaria Oversight Panel.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-slate-950 p-2 rounded-2xl border border-slate-800">
          <Building2 className="w-4 h-4 text-amber-400 ml-2 shrink-0" />
          <select
            value={currentProject._id}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="bg-slate-950 text-white text-xs font-semibold rounded-xl px-3 py-2 border border-slate-800 focus:outline-none focus:border-amber-500"
          >
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.ticketId} - {p.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* OVERVIEW SUMMARY */}
      <div className="bg-slate-900 border border-slate-800 shadow-lg rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-[11px] font-bold">
                {currentProject.status}
              </span>
              <span className="text-xs font-mono text-slate-400">{currentProject.ticketId}</span>
            </div>
            <h2 className="text-xl font-bold text-white mt-1">{currentProject.title}</h2>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 mt-1">
              <span className="flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-amber-400" /> {currentProject.clientName}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />{' '}
                {currentProject.siteAddress || currentProject.targetLocation}
              </span>
            </div>
          </div>

          <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 min-w-[220px]">
            <div className="flex justify-between items-center text-xs font-mono mb-1.5">
              <span className="text-slate-300">Total Progress:</span>
              <span className="text-amber-400 font-bold">{currentProject.completionPercentage}%</span>
            </div>
            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-amber-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${currentProject.completionPercentage}%` }}
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-2 font-mono text-right">
              Phase: {currentProject.currentPhase}
            </p>
          </div>
        </div>

        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-200">
            <DollarSign className="w-4 h-4 text-amber-400" />
            <span>Financial Escrow & Commission Distribution (12.5% Total Cut)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-[10px] font-mono uppercase block mb-1">
                Total Agreed Value
              </span>
              <p className="text-white font-bold font-mono text-sm">{formatCurrency(totalContract)}</p>
              <span className="text-[10px] text-emerald-400 font-mono">
                Funded: {formatCurrency(currentProject.fundedAmount)}
              </span>
            </div>
            <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
              <span className="text-slate-300 text-[10px] font-mono uppercase block mb-1">
                Consulting Firm Fee (10%)
              </span>
              <p className="text-amber-400 font-bold font-mono text-sm">{formatCurrency(firmShare)}</p>
            </div>
            <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
              <span className="text-slate-300 text-[10px] font-mono uppercase block mb-1">
                AsaMaria Bridge Fee (2.5%)
              </span>
              <p className="text-amber-400 font-bold font-mono text-sm">{formatCurrency(asaMariaShare)}</p>
            </div>
            <div className="bg-amber-500/15 p-3 rounded-xl border border-amber-500/30">
              <span className="text-amber-300 text-[10px] font-mono uppercase font-semibold block mb-1">
                Net Direct Construction (87.5%)
              </span>
              <p className="text-white font-bold font-mono text-sm">
                {formatCurrency(netConstructionBudget)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-2xl border border-slate-800 shadow-md">
        <button
          onClick={() => setActiveTab('UPDATES')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${
            activeTab === 'UPDATES'
              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <Mail className="w-3.5 h-3.5" /> Progress Dispatch Log ({(currentProject.siteUpdates || []).length})
        </button>
        <button
          onClick={() => setActiveTab('SEND_REPORT')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${
            activeTab === 'SEND_REPORT'
              ? 'bg-amber-500 text-slate-950'
              : 'bg-slate-950 text-amber-400 border border-amber-500/30'
          }`}
        >
          <Send className="w-3.5 h-3.5" /> + Dispatch Progress Update to Owner
        </button>
      </div>

      {sendSuccessAlert && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-center gap-3 text-emerald-950 text-xs font-bold">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            Progress update synced to {currentProject.clientName}'s BuildHome Milestone Tracker!
          </span>
        </div>
      )}

      {activeTab === 'UPDATES' && (
        <div className="space-y-4">
          {(currentProject.siteUpdates || []).map((update) => (
            <div
              key={update.updateId}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3"
            >
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono text-amber-400 font-bold">
                    {update.updateId} • {update.date}
                  </span>
                  <h3 className="text-base font-bold text-white mt-0.5">{update.subject}</h3>
                </div>
                <span className="px-3 py-1 rounded-full bg-slate-950 border border-slate-700 text-amber-400 text-xs font-mono font-bold flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" /> +{update.progressIncrease}%
                </span>
              </div>
              <p className="text-xs text-slate-200 whitespace-pre-line">{update.message}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'SEND_REPORT' && (
        <form
          onSubmit={handleSendProgressReport}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-slate-300 font-mono mb-1">Update Subject *</label>
              <input
                type="text"
                required
                value={mailSubject}
                onChange={(e) => setMailSubject(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-mono mb-1">Construction Phase</label>
              <select
                value={mailPhase}
                onChange={(e) => setMailPhase(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white"
              >
                <option value="Site Preparation & Excavation">Site Preparation & Excavation</option>
                <option value="Foundation & Substructure">Foundation & Substructure</option>
                <option value="Superstructure Framing">Superstructure Framing</option>
                <option value="Roofing & Enclosure">Roofing & Enclosure</option>
                <option value="MEP Systems">MEP Systems</option>
                <option value="Interior & Exterior Finishing">Interior & Exterior Finishing</option>
                <option value="Final Inspection & Handover">Final Inspection & Handover</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-amber-400 font-mono font-bold">Progress Delta (%):</span>
            <input
              type="number"
              min="1"
              max="50"
              value={mailProgressInc}
              onChange={(e) => setMailProgressInc(e.target.value)}
              className="w-20 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-center font-mono font-bold text-amber-400"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-mono mb-1">Progress Details *</label>
            <textarea
              required
              rows={5}
              value={mailBody}
              onChange={(e) => setMailBody(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-slate-100"
            />
          </div>

          <div>
            <label className="cursor-pointer bg-slate-950 border border-slate-700 px-4 py-2 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-2">
              <Paperclip className="w-4 h-4 text-amber-400" /> Attach Site Evidence
              <input type="file" multiple onChange={handleFileUpload} className="hidden" />
            </label>
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {attachments.map((f, i) => (
                  <span key={i} className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 font-mono">
                    <FileText className="w-3 h-3 inline mr-1 text-amber-400" />
                    {f}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> Dispatch Progress Report
            </button>
          </div>
        </form>
      )}
    </div>
  );
}