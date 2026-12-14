import React, { useEffect, useRef, useState } from 'react';
import { 
  Send, 
  FileText, 
  Building2, 
  Paperclip, 
  CheckCircle2, 
  Clock, 
  Mail, 
  Sparkles, 
  Download, 
  Edit3, 
  Eye, 
  ShieldCheck, 
  Plus, 
  X, 
  Search, 
  ChevronRight, 
  User, 
  DollarSign, 
  Briefcase,
  AlertCircle,
  Loader2,
  Percent,
  Upload,
  Inbox,
  Trash2
} from 'lucide-react';
import {
  getDirectiveWorkApi,
  uploadDirectiveDocumentApi,
  deleteDirectiveDocumentApi,
  adjustDirectiveFeeApi,
  completeDirectiveApi,
  computeFeeSplit,
  MIN_LEGAL_PERCENT
} from '../../api/legal/Assignlegalapi';

const naira = (n) => `₦${Number(n || 0).toLocaleString('en-NG')}`;

export function AsaMariaLegalStudioMailer() {
  const [activeTab, setActiveTab] = useState('jobs'); // 'jobs' | 'deed_studio' | 'mailer'
  const [selectedDeed, setSelectedDeed] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // ACCEPTED JOBS (arrive here after "Accept" on the Assigned Directives page)
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);
  const [linkedJob, setLinkedJob] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [deletingDocIndex, setDeletingDocIndex] = useState(null);
  const [feeInput, setFeeInput] = useState('');
  const [feeMsg, setFeeMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [mailError, setMailError] = useState('');
  const fileRef = useRef(null);

  // Mailer State
  const [emailForm, setEmailForm] = useState({
    recipientEmail: '',
    recipientName: '',
    subject: '',
    messageBody: '',
    attachments: []
  });

  const [mailSentSuccess, setMailSentSuccess] = useState(false);

  const loadJobs = async () => {
    try {
      setJobsLoading(true);
      const res = await getDirectiveWorkApi();
      setJobs(res.data || []);
    } catch (err) {
      setJobsError(err?.response?.data?.message || 'Could not load accepted jobs.');
    } finally {
      setJobsLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const patchJob = (updated) => {
    setJobs((prev) => prev.map((j) => (j._id === updated._id ? updated : j)));
    setSelectedJob((prev) => (prev?._id === updated._id ? updated : prev));
  };

  const dynamicDeeds = jobs.map((job) => ({
  deedId: job.deedNumber || `DEED-${job.directiveId}`,
  projectRef: job.title,
  unitParcel: job.propertyRef || 'N/A Parcel Location',
  assignor: 'Studio Miller Ventures / AsaMaria Legal',
  assignee: job.clientName || 'Valued Client',
  consideration: naira(job.propertyValue || 0),
  surveyPlanNo: job.surveyPlanNo || job.titleNumber || 'LA/2026/SP/PENDING',
  status: job.status === 'COMPLETED' ? 'EXECUTED' : 'DRAFTED',
  dateCreated: job.createdAt || 'Recent',
  linkedDirectiveId: job.directiveId,
  titleSearchRef: job.outcomeStatus || 'IN PROGRESS',
  rawJob: job,
  clauses: {
    covenants: 'Standard assignor title warranty & indemnity clause included.',
    completionDate: job.dueDate || 'Upon Execution',
    escrowTerms: 'Full legal consideration verified.'
  }
}));
  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedJob) return;
    try {
      setUploading(true);
      setJobsError('');
      const res = await uploadDirectiveDocumentApi(selectedJob._id, file);
      patchJob(res.data.directive);
    } catch (err) {
      setJobsError(err?.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleRemoveDoc = async (docIndex) => {
    if (!selectedJob) return;
    try {
      setDeletingDocIndex(docIndex);
      const res = await deleteDirectiveDocumentApi(selectedJob._id, docIndex);
      patchJob(res.data.directive);
    } catch (err) {
      alert(err?.response?.data?.message || 'Could not remove document.');
    } finally {
      setDeletingDocIndex(null);
    }
  };

  const handleLowerFee = async () => {
    const pct = Number(feeInput);
    const current = selectedJob?.feeOffer?.totalPercent;
    const floor = selectedJob?.minRate ?? MIN_LEGAL_PERCENT;
    if (!pct || pct >= current || pct < floor) {
      setFeeMsg(`Enter a rate below ${current}% and at least ${floor}%.`);
      return;
    }
    try {
      setFeeMsg('');
      const res = await adjustDirectiveFeeApi(selectedJob._id, pct);
      patchJob(res.data.directive);
      setFeeInput('');
      setFeeMsg(`Rate lowered to ${pct}%. The client now sees the new fee.`);
    } catch (err) {
      setFeeMsg(err?.response?.data?.message || 'Could not change the rate.');
    }
  };

  const canComplete = (j) =>
    j.status === 'IN_PROGRESS' &&
    j.attachments?.length > 0 &&
    (j.kind !== 'TITLE_SEARCH' || (j.outcomeStatus && j.outcomeStatus !== 'PENDING_SEARCH'));

  const prepareCompletionMail = (job) => {
    setLinkedJob(job);
    setMailError('');
    setEmailForm({
      recipientName: job.clientName || '',
      recipientEmail: job.clientEmail || '',
      subject: `EXECUTED: ${job.title} — ${job.propertyRef}`,
      messageBody: `Dear ${job.clientName || 'Client'},\n\nYour legal matter (${job.directiveId}) for ${job.propertyRef} is now fully EXECUTED and complete. The finished document(s) are attached.\n\nWarm regards,\nLegal Desk - AsaMaria Legal`,
      attachments: (job.attachments || []).map((a) => ({ name: a.name, size: a.size })),
    });
    setActiveTab('mailer');
  };

  const handleSendMail = async (e) => {
    e.preventDefault();
    if (!linkedJob) {
      setMailSentSuccess(true);
      setTimeout(() => setMailSentSuccess(false), 4000);
      return;
    }
    try {
      setSending(true);
      setMailError('');
      const { recipientEmail, recipientName, subject, messageBody } = emailForm;
      const res = await completeDirectiveApi(linkedJob._id, { recipientEmail, recipientName, subject, messageBody });
      
      // Update local state and reflect 'EXECUTED' status
      patchJob(res.data.directive);
      setLinkedJob(null);
      setSelectedJob(null);
      setMailSentSuccess(true);
      
      setTimeout(() => setMailSentSuccess(false), 4000);
      setActiveTab('jobs');
    } catch (err) {
      setMailError(err?.response?.data?.message || 'Mail failed to send. The job is still open.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans text-slate-100">
      
      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Deed Studio & Legal Mailer</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
              Studio Miller Project Suite
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Draft, execute, and convey Deeds of Assignment for live projects and dispatch legal files directly to clients.
          </p>
        </div>

        {/* TAB NAVIGATION */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-1 rounded-2xl">
          <button
            onClick={() => setActiveTab('jobs')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'jobs'
                ? 'bg-gradient-to-r from-amber-600 to-yellow-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Accepted Jobs ({jobs.filter((j) => j.status === 'IN_PROGRESS').length})</span>
          </button>

          <button
            onClick={() => setActiveTab('deed_studio')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'deed_studio'
                ? 'bg-gradient-to-r from-amber-600 to-yellow-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Studio Miller Deeds ({dynamicDeeds.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('mailer')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'mailer'
                ? 'bg-gradient-to-r from-amber-600 to-yellow-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Dispatch Mailer</span>
          </button>
        </div>
      </div>

      {/* TAB 0: ACCEPTED JOBS */}
      {activeTab === 'jobs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            {jobsError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4" /> {jobsError}
              </div>
            )}
            {jobsLoading ? (
              <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 text-amber-400 animate-spin" /></div>
            ) : jobs.length === 0 ? (
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-10 text-center space-y-2">
                <Inbox className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-300">No accepted jobs yet</p>
                <p className="text-xs text-slate-500">Accept a job in Assigned Directives and it shows up here.</p>
              </div>
            ) : (
              jobs.map((job) => (
                <div
                  key={job._id}
                  onClick={() => { setSelectedJob(job); setFeeMsg(''); }}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                    selectedJob?._id === job._id
                      ? 'bg-slate-900 border-amber-500/50 ring-1 ring-amber-500/20'
                      : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-amber-400">{job.directiveId}</span>
                      <h3 className="text-sm font-bold text-white mt-0.5">{job.title}</h3>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 ${
                      job.status === 'COMPLETED'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                    }`}>
                      {job.status === 'COMPLETED' ? 'Executed & Mailed' : 'In Progress'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{job.clientName}</span>
                    <span className="flex items-center gap-1 font-mono"><Paperclip className="w-3 h-3" />{job.attachments?.length || 0} files</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-6">
            {selectedJob ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5 sticky top-24">
                <div className="border-b border-slate-800 pb-4">
                  <span className="text-[10px] font-mono font-bold text-amber-400">{selectedJob.directiveId}</span>
                  <h3 className="text-sm font-bold text-white">{selectedJob.title}</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">{selectedJob.propertyRef}</p>
                </div>

                <p className="text-xs text-slate-300 bg-slate-950/80 p-3.5 rounded-xl border border-slate-800/80 leading-relaxed">{selectedJob.instructionNote}</p>

                {/* DOCUMENTS */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Paperclip className="w-3.5 h-3.5 text-amber-400" /> Finished Documents ({selectedJob.attachments?.length || 0})
                    </span>
                    {selectedJob.status === 'IN_PROGRESS' && (
                      <>
                        <input ref={fileRef} type="file" className="hidden" onChange={handleUpload} />
                        <button
                          onClick={() => fileRef.current?.click()}
                          disabled={uploading}
                          className="text-[11px] text-amber-400 hover:underline font-semibold flex items-center gap-1 disabled:opacity-60"
                        >
                          {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />} Upload
                        </button>
                      </>
                    )}
                  </div>
                  {(selectedJob.attachments || []).map((f, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 truncate">
                        <FileText className="w-4 h-4 text-amber-400 shrink-0" />
                        <div className="truncate">
                          <p className="text-xs font-medium text-slate-200 truncate">{f.name}</p>
                          <span className="text-[10px] text-slate-500">{f.size}</span>
                        </div>
                      </div>
                      
                      {/* Removable Upload Action */}
                      {selectedJob.status === 'IN_PROGRESS' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveDoc(i)}
                          disabled={deletingDocIndex === i}
                          className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-900 rounded-lg transition-colors shrink-0"
                          title="Remove document"
                        >
                          {deletingDocIndex === i ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-400" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  ))}
                  {!selectedJob.attachments?.length && <p className="text-xs text-slate-500">No document uploaded yet.</p>}
                </div>

                {selectedJob.status === 'IN_PROGRESS' ? (
                  <button
                    disabled={!canComplete(selectedJob)}
                    onClick={() => prepareCompletionMail(selectedJob)}
                    className={`w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 ${
                      canComplete(selectedJob)
                        ? 'bg-gradient-to-r from-amber-600 to-yellow-500 text-white shadow-lg shadow-amber-600/20'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Mail className="w-4 h-4" /> Compose Execution & Completion Mail
                  </button>
                ) : (
                  <p className="text-xs text-emerald-400 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Executed & Mailed {selectedJob.deliveredAt}</p>
                )}
              </div>
            ) : (
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-8 text-center space-y-3">
                <Briefcase className="w-8 h-8 text-slate-600 mx-auto" />
                <h4 className="text-sm font-bold text-slate-300">No Job Selected</h4>
                <p className="text-xs text-slate-500">Select an accepted job to upload documents, manage files, and send completion mail.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: LIVE STUDIO MILLER DEEDS */}
      {activeTab === 'deed_studio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Studio Miller Active Deeds</span>
              <span className="text-xs text-amber-400 font-mono font-semibold">{dynamicDeeds.length} Legal Instruments</span>
            </div>

            {dynamicDeeds.length === 0 ? (
              <div className="p-8 text-center bg-slate-900/40 border border-slate-800 rounded-3xl text-slate-500 text-xs">
                No active deeds found. Accept an assigned directive to create a live deed.
              </div>
            ) : (
              dynamicDeeds.map((deed) => {
                const isSelected = selectedDeed?.deedId === deed.deedId;
                return (
                  <div
                    key={deed.deedId}
                    onClick={() => setSelectedDeed(deed)}
                    className={`p-5 rounded-2xl border transition-all cursor-pointer space-y-3 ${
                      isSelected
                        ? 'bg-slate-900 border-amber-500/50 shadow-lg shadow-amber-500/5 ring-1 ring-amber-500/20'
                        : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold text-amber-400">{deed.deedId}</span>
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                            {deed.projectRef}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-white mt-1">{deed.unitParcel}</h3>
                      </div>

                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 ${
                        deed.status === 'EXECUTED'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}>
                        {deed.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase">Assignor (Vendor)</span>
                        <span className="text-slate-200 font-medium">{deed.assignor}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase">Assignee (Purchaser)</span>
                        <span className="text-slate-200 font-medium">{deed.assignee}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1 text-slate-400">
                      <span className="font-mono text-emerald-400 font-bold">{deed.consideration}</span>
                      <span className="font-mono text-slate-500">{deed.titleSearchRef}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="lg:col-span-6">
            {selectedDeed ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5 sticky top-24">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-amber-400">{selectedDeed.deedId}</span>
                    <h3 className="text-sm font-bold text-white">Deed of Assignment Preview</h3>
                  </div>
                  <button 
                    onClick={() => setShowPreviewModal(true)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold hover:bg-slate-700 flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" /> Full Document
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider block">Property & Survey Parcel</span>
                    <p className="text-slate-200 font-medium bg-slate-950 p-3 rounded-xl border border-slate-800 mt-1">
                      {selectedDeed.unitParcel}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider block">Key Operative Clauses</span>
                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-slate-300 leading-relaxed">
                      <p><strong className="text-amber-400">Consideration:</strong> {selectedDeed.consideration}</p>
                      <p><strong className="text-amber-400">Covenants:</strong> {selectedDeed.clauses.covenants}</p>
                    </div>
                  </div>
                </div>

                {selectedDeed.status !== 'EXECUTED' && (
                  <div className="pt-4 border-t border-slate-800">
                    <button 
                      onClick={() => prepareCompletionMail(selectedDeed.rawJob)}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-yellow-500 text-white font-bold text-xs shadow-lg shadow-amber-600/20 flex items-center justify-center gap-2"
                    >
                      <Send className="w-3.5 h-3.5" /> Dispatch & Execute via Mailer
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-8 text-center space-y-3">
                <FileText className="w-8 h-8 text-slate-600 mx-auto" />
                <h4 className="text-sm font-bold text-slate-300">No Deed Selected</h4>
                <p className="text-xs text-slate-500">Select a Studio Miller deed instrument from the left to inspect clauses or dispatch via the Legal Mailer.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LEGAL MAILER DISPATCH */}
      {activeTab === 'mailer' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Client Document Dispatch Mailer</h3>
                <p className="text-xs text-slate-400">Send executed Deeds, Title Search CTCs, and closing packs to clients.</p>
              </div>
            </div>
          </div>

          {mailSentSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3 text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Legal closing pack successfully dispatched! Deed marked as EXECUTED.</span>
            </div>
          )}

          {linkedJob && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center justify-between gap-2">
              <span>Completing <strong>{linkedJob.directiveId}</strong> — sending marks the job as EXECUTED and completed.</span>
              <button type="button" onClick={() => setLinkedJob(null)} className="underline font-semibold">Unlink</button>
            </div>
          )}

          <form onSubmit={handleSendMail} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Recipient Name / Company</label>
                <input
                  type="text"
                  value={emailForm.recipientName}
                  onChange={(e) => setEmailForm({...emailForm, recipientName: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:border-amber-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Recipient Email</label>
                <input
                  type="email"
                  value={emailForm.recipientEmail}
                  onChange={(e) => setEmailForm({...emailForm, recipientEmail: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:border-amber-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Subject Line</label>
              <input
                type="text"
                value={emailForm.subject}
                onChange={(e) => setEmailForm({...emailForm, subject: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:border-amber-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Email Body</label>
              <textarea
                rows={6}
                value={emailForm.messageBody}
                onChange={(e) => setEmailForm({...emailForm, messageBody: e.target.value})}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:border-amber-500 focus:outline-none leading-relaxed"
                required
              />
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-end">
              <button
                type="submit"
                disabled={sending}
                className="px-6 py-2.5 disabled:opacity-60 rounded-xl bg-gradient-to-r from-amber-600 to-yellow-500 text-white font-bold text-xs shadow-lg shadow-amber-600/20 flex items-center gap-2"
              >
                {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />} {linkedJob ? 'Send & Complete Job' : 'Dispatch Mailer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DOCUMENT PREVIEW MODAL */}
      {showPreviewModal && selectedDeed && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-400" /> {selectedDeed.deedId} Instrument Document
              </h3>
              <button onClick={() => setShowPreviewModal(false)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 font-mono text-xs text-slate-300 space-y-4 max-h-96 overflow-y-auto leading-relaxed">
              <p className="text-center font-bold text-white text-sm">THIS DEED OF ASSIGNMENT</p>
              <p className="text-center text-slate-500">Made this {selectedDeed.dateCreated}</p>
              <p>BETWEEN <strong>{selectedDeed.assignor}</strong> (hereinafter called the ASSIGNOR) of the one part.</p>
              <p>AND <strong>{selectedDeed.assignee}</strong> (hereinafter called the ASSIGNEE) of the other part.</p>
              <p>WHEREIN the Assignor is the beneficial owner of that property known as <strong>{selectedDeed.unitParcel}</strong>.</p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 hover:bg-slate-700"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}