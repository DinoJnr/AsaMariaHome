import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Wrench,
  Zap,
  AlertCircle,
  Phone,
  ArrowLeft,
  Building2,
  Camera,
  ArrowRight,
  AlertTriangle,
  Plus,
  Image as ImageIcon,
} from 'lucide-react';
import {
  getWorkerPortalOverviewApi,
  workerJobDecisionApi,
  workerUploadInspectionPhotosApi,
} from '../../api/maintenance/maintenance.api';

export function AsaMariaDispatchedJobs() {
  const location = useLocation();
  const navigate = useNavigate();

  const [artisanRegisteredTrades, setArtisanRegisteredTrades] = useState(['General']);
  const [selectedTrade, setSelectedTrade] = useState('All');
  const [jobs, setJobs] = useState([]);
  const [activeJobId, setActiveJobId] = useState(location.state?.selectedJobId || '');
  const [loading, setLoading] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const loadJobs = async () => {
    try {
      setLoading(true);
      const res = await getWorkerPortalOverviewApi();
      const w = res.worker || {};
      const trades = w.trades?.length
        ? w.trades.map((t) => t.tradeName.split(' ')[0])
        : [w.serviceCategory || 'General'];
      setArtisanRegisteredTrades(trades);

      const mapped = (res.jobs || [])
        .filter((t) => !['COMPLETED_AND_PAID', 'REJECTED_BY_ADMIN'].includes(t.status))
        .map((t) => ({
          _id: t._id,
          id: t.jobId,
          rawTicket: t,
          tradeType: t.tradeKey
            ? t.tradeKey.charAt(0).toUpperCase() + t.tradeKey.slice(1)
            : 'General',
          icon: t.tradeKey === 'electrical' ? Zap : Wrench,
          title: t.issueCategory,
          property: t.propertyTitle,
          address: t.propertyAddress,
          clientName: `${t.tenantName} (Tenant)`,
          clientPhone: t.tenantPhone,
          clientEmail: t.tenantEmail,
          tenantComplaint: t.description,
          tenantUploadedPhotos: t.tenantFaultPhotos || [],
          adminDirective:
            t.adminNote ||
            'Inspect fault with tenant present, submit itemized material + workmanship quotation before purchasing parts.',
          deadline: t.scheduledDate || 'Scheduled Visit',
          payout: t.netWorkmanship || t.grossWorkmanship || 0,
          status:
            t.status === 'DISPATCHED_PENDING_WORKER'
              ? 'Pending Decision'
              : 'On-Site Inspection',
          agentInspectionPhotos: t.agentInspectionPhotos || [],
        }));

      setJobs(mapped);
      if (mapped.length > 0 && !mapped.some((j) => j.id === activeJobId)) {
        setActiveJobId(location.state?.selectedJobId || mapped[0].id);
      }
    } catch (err) {
      console.error('Failed to load dispatched jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  useEffect(() => {
    if (location.state?.selectedJobId) {
      setActiveJobId(location.state.selectedJobId);
    }
  }, [location.state]);

  const activeJob = jobs.find((j) => j.id === activeJobId) || jobs[0];

  const filteredJobs = jobs.filter((job) => {
    if (selectedTrade === 'All') return true;
    return job.tradeType.toLowerCase() === selectedTrade.toLowerCase();
  });

  const handleJobDecision = async (job, decision) => {
    try {
      await workerJobDecisionApi(job._id, decision);
      await loadJobs();
    } catch (err) {
      alert(err.response?.data?.message || 'Unable to update directive.');
    }
  };

  const handleAddOptionalAgentPhoto = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !activeJob) return;
    try {
      setUploadingPhoto(true);
      await workerUploadInspectionPhotosApi(activeJob._id, files);
      await loadJobs();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to upload inspection photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleProceedToCollation = () => {
    navigate('/fieldwork/collation', {
      state: {
        job: activeJob.rawTicket,
        allActiveJobs: jobs.map((j) => j.rawTicket),
      },
    });
  };

  const tradeFilterTabs = ['All', ...Array.from(new Set(jobs.map((j) => j.tradeType)))];

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <button
            onClick={() => navigate('/fieldwork/dashboard')}
            className="text-xs font-mono text-slate-400 hover:text-amber-400 flex items-center gap-1 mb-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Field Dashboard</span>
          </button>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Dispatched Work Directives
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-slate-400">Qualifications Verified:</span>
            {artisanRegisteredTrades.map((t, i) => (
              <span
                key={i}
                className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono font-bold"
              >
                ✓ {t}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800 self-start md:self-auto">
          {tradeFilterTabs.map((t) => (
            <button
              key={t}
              onClick={() => setSelectedTrade(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedTrade === t
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-xs font-mono text-slate-400">
          Loading dispatched work orders...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            <span className="text-[10px] font-mono uppercase text-slate-500 font-bold block px-1">
              Assigned Directives ({filteredJobs.length})
            </span>

            {filteredJobs.length === 0 ? (
              <div className="p-8 bg-slate-900 border border-slate-800 rounded-2xl text-center space-y-2">
                <AlertCircle className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-xs text-slate-400">
                  No active directives remaining in dispatched queue.
                </p>
              </div>
            ) : (
              filteredJobs.map((job) => {
                const IconComp = job.icon;
                const isSelected = job.id === activeJob?.id;

                return (
                  <div
                    key={job.id}
                    onClick={() => setActiveJobId(job.id)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden ${
                      isSelected
                        ? 'bg-slate-900 border-amber-500 shadow-xl'
                        : 'bg-slate-900/60 border-slate-800/80'
                    }`}
                  >
                    {isSelected && (
                      <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-amber-500" />
                    )}

                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-slate-950 border border-slate-800 rounded-xl text-amber-400">
                          <IconComp className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[10px] font-mono font-bold text-slate-500 block">
                            {job.id}
                          </span>
                          <h3 className="text-sm font-bold text-white line-clamp-1">{job.title}</h3>
                        </div>
                      </div>
                      <span className="text-[9px] px-2 py-0.5 rounded font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase">
                        {job.status}
                      </span>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
                      <span className="truncate">{job.property}</span>
                      <span className="text-[10px] font-mono text-slate-500">{job.deadline}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {activeJob && (
            <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase">
                    {activeJob.tradeType}
                  </span>
                  <h2 className="text-lg font-bold text-white mt-1">{activeJob.title}</h2>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-950 border border-slate-800/80 rounded-xl text-xs">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-slate-500 uppercase font-bold block">
                    Apartment Location
                  </span>
                  <p className="font-bold text-slate-200 flex items-start gap-1">
                    <Building2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>{activeJob.address}</span>
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-slate-500 uppercase font-bold block">
                    Tenant Contact
                  </span>
                  <p className="font-bold text-slate-200">{activeJob.clientName}</p>
                  <a
                    href={`tel:${activeJob.clientPhone}`}
                    className="text-emerald-400 hover:underline font-mono inline-flex items-center gap-1"
                  >
                    <Phone className="w-3 h-3" /> {activeJob.clientPhone}
                  </a>
                </div>
              </div>

              {activeJob.status === 'Pending Decision' && (
                <div className="p-5 bg-amber-500/5 border border-amber-500/20 rounded-2xl space-y-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-white">Accept Work Directive</h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Accept this assignment to view the tenant's uploaded fault photos, inspect the apartment, and submit your material & workmanship quotation.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleJobDecision(activeJob, 'accept')}
                      className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all"
                    >
                      Accept Directive & View Tenant Fault Evidence
                    </button>
                    <button
                      onClick={() => handleJobDecision(activeJob, 'reject')}
                      className="px-4 py-2.5 bg-slate-950 text-rose-400 border border-rose-500/30 font-bold text-xs rounded-xl transition-all"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}

              {activeJob.status === 'On-Site Inspection' && (
                <div className="space-y-5">
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4" />
                        Tenant's Reported Complaint & Uploaded Fault Photos
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        From Tenant Portal
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 bg-slate-900 p-3 rounded-xl border border-slate-800">
                      "{activeJob.tenantComplaint}"
                    </p>

                    {activeJob.tenantUploadedPhotos.length > 0 && (
                      <div className="flex flex-wrap gap-3">
                        {activeJob.tenantUploadedPhotos.map((src, i) => (
                          <img
                            key={i}
                            src={src}
                            alt="Tenant Fault"
                            className="w-24 h-24 rounded-xl object-cover border border-amber-500/30"
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Camera className="w-4 h-4 text-sky-400" />
                        <h3 className="text-xs font-bold text-white">
                          Agent On-Site Inspection Photos (Optional)
                        </h3>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        Sent back to Admin Update Feed
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      {activeJob.agentInspectionPhotos.map((imgSrc, idx) => (
                        <div
                          key={idx}
                          className="relative rounded-xl overflow-hidden border border-slate-700 h-20 group"
                        >
                          <img
                            src={imgSrc}
                            alt="Agent Inspection"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}

                      <label className="h-20 border-2 border-dashed border-slate-800 hover:border-amber-500/50 bg-slate-900/50 rounded-xl flex flex-col items-center justify-center gap-1 text-slate-400 transition-all cursor-pointer">
                        <Plus className="w-4 h-4 text-amber-400" />
                        <span className="text-[10px] font-bold">
                          {uploadingPhoto ? 'Uploading...' : '+ Add Optional Photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleAddOptionalAgentPhoto}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleProceedToCollation}
                    className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    <span>Proceed to Material Quotation & Funding Request</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}