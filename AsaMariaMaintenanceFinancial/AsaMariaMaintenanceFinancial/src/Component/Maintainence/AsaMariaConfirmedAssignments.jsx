import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  HardHat,
  MapPin,
  User,
  Phone,
  Search,
  Check,
} from 'lucide-react';
import {
  getAdminPropertyCareOverviewApi,
  adminCompleteSignOffApi,
} from '../../api/maintenance/maintenance.api';

export function AsaMariaConfirmedAssignments() {
  const [activeFilter, setActiveFilter] = useState('ALL'); // ALL, ON_SITE, COMPLETED
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmedJobs, setConfirmedJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadConfirmedJobs = async () => {
    try {
      setLoading(true);
      const res = await getAdminPropertyCareOverviewApi();
      const tickets = res.tickets || [];

      const relevant = tickets
        .filter((t) =>
          [
            'ON_SITE_INSPECTION',
            'QUOTED_PENDING_MATERIAL_PAY',
            'MATERIAL_FUNDED_PURCHASING',
            'EXECUTING_WORK',
            'AWAITING_ADMIN_SIGN_OFF',
            'COMPLETED_AND_PAID',
          ].includes(t.status)
        )
        .map((t) => ({
          _id: t._id,
          id: t.assignmentId || t.jobId,
          requestId: t.ticketId,
          tenantName: t.tenantName,
          tenantPhone: t.tenantPhone,
          propertyAddress: t.propertyAddress,
          issueCategory: t.issueCategory,
          description: t.description,
          assignedPartnerName:
            t.assignedWorker?.companyName || t.assignedWorker?.name || 'Verified Specialist',
          assignedPartnerPhone: t.assignedWorker?.phone || '',
          cautionBalance: t.activity?.cautionFee ?? 0,
          totalRepairCost: t.totalRepairCost || 0,
          stageLabel: t.status.replace(/_/g, ' '),
          workStatus: t.status === 'COMPLETED_AND_PAID' ? 'COMPLETED' : 'ON_SITE',
          siteArrivalDate: t.siteArrivalDate
            ? new Date(t.siteArrivalDate).toLocaleString()
            : 'Confirmed',
          completedDate: t.completedAt
            ? new Date(t.completedAt).toLocaleString()
            : null,
        }));

      setConfirmedJobs(relevant);
    } catch (err) {
      console.error('Failed to load confirmed assignments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfirmedJobs();
  }, []);

  const handleMarkCompleted = async (job) => {
    try {
      await adminCompleteSignOffApi(job._id);
      await loadConfirmedJobs();
    } catch (err) {
      alert(err.response?.data?.message || 'Unable to sign off job.');
    }
  };

  const filteredJobs = confirmedJobs.filter((job) => {
    const matchesFilter =
      activeFilter === 'ALL' ||
      (activeFilter === 'ON_SITE' && job.workStatus === 'ON_SITE') ||
      (activeFilter === 'COMPLETED' && job.workStatus === 'COMPLETED');
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      job.propertyAddress.toLowerCase().includes(q) ||
      job.tenantName.toLowerCase().includes(q) ||
      job.assignedPartnerName.toLowerCase().includes(q) ||
      job.id.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(val || 0);

  return (
    <div className="space-y-6 text-slate-100 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <CheckCircle2 className="w-4 h-4" />
            <span>AsaMaria Property Care • Site Execution Desk</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Confirmed Assignments</h1>
          <p className="text-xs text-slate-400 mt-1">
            Track confirmed work orders accepted by partner specialists. Monitor real-time site presence and sign off on finished maintenance jobs.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 text-xs">
          <button
            onClick={() => setActiveFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-all ${
              activeFilter === 'ALL'
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All ({confirmedJobs.length})
          </button>
          <button
            onClick={() => setActiveFilter('ON_SITE')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-all ${
              activeFilter === 'ON_SITE'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            On-Site ({confirmedJobs.filter((j) => j.workStatus === 'ON_SITE').length})
          </button>
          <button
            onClick={() => setActiveFilter('COMPLETED')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-all ${
              activeFilter === 'COMPLETED'
                ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Completed ({confirmedJobs.filter((j) => j.workStatus === 'COMPLETED').length})
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-between items-center bg-slate-900/50 p-3 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search by Address, Tenant, or Partner..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
          />
        </div>
        <div className="text-xs font-mono text-slate-500 text-right w-full sm:w-auto">
          Showing {filteredJobs.length} confirmed active & completed assignments
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs font-mono text-slate-400">
          Syncing active site assignments...
        </div>
      ) : (
        <div className="space-y-4">
          {filteredJobs.map((job) => (
            <div
              key={job._id}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 hover:border-slate-700 transition-all"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 font-mono text-[11px] font-bold text-emerald-400">
                    {job.id}
                  </span>
                  <div>
                    <h3 className="font-bold text-base text-white">{job.issueCategory}</h3>
                    <span className="text-[10px] font-mono text-slate-500">
                      Ref Request: {job.requestId} • Stage: {job.stageLabel}
                    </span>
                  </div>
                </div>

                <div>
                  {job.workStatus === 'ON_SITE' ? (
                    <span className="px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold flex items-center gap-1.5 animate-pulse">
                      <HardHat className="w-4 h-4" /> Specialist Currently On-Site
                    </span>
                  ) : (
                    <span className="px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-mono font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Work Order Completed & Signed Off
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                <div className="space-y-2 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-slate-500 font-mono text-[10px] uppercase block">
                    House Address & Tenant
                  </span>
                  <p className="text-slate-200 font-bold flex items-start gap-1.5 leading-relaxed">
                    <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" /> {job.propertyAddress}
                  </p>
                  <div className="pt-2 border-t border-slate-800/80 text-[11px]">
                    <p className="text-slate-300 font-semibold flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-amber-400" /> {job.tenantName}
                    </p>
                    <p className="text-slate-500 font-mono flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-slate-500" /> {job.tenantPhone}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-col justify-between">
                  <div>
                    <span className="text-slate-500 font-mono text-[10px] uppercase block">
                      Reported Fault
                    </span>
                    <p className="text-slate-300 leading-relaxed font-sans mt-0.5">
                      "{job.description}"
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80">
                    <span className="text-slate-500 text-[10px] font-mono block">
                      Confirmed Partner Specialist:
                    </span>
                    <p className="font-bold text-white mt-0.5">{job.assignedPartnerName}</p>
                    <p className="text-amber-400 font-mono text-[11px]">{job.assignedPartnerPhone}</p>
                  </div>
                </div>

                <div className="space-y-2 bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-col justify-between">
                  <div>
                    <span className="text-slate-500 font-mono text-[10px] uppercase block">
                      Caution Fee Escrow Tracker
                    </span>
                    <div className="flex justify-between items-center mt-2 pt-1">
                      <span className="text-slate-400">Remaining Balance:</span>
                      <span className="font-mono font-bold text-emerald-400 text-sm">
                        {formatCurrency(job.cautionBalance)}
                      </span>
                    </div>
                    {job.totalRepairCost > 0 && (
                      <div className="flex justify-between items-center mt-1 text-[11px]">
                        <span className="text-slate-400">Quoted Repair Cost:</span>
                        <span className="font-mono font-bold text-amber-400">
                          {formatCurrency(job.totalRepairCost)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 text-[10px] font-mono text-slate-500 space-y-0.5">
                    <p>
                      Site Arrival: <strong className="text-slate-300">{job.siteArrivalDate}</strong>
                    </p>
                    {job.completedDate && (
                      <p>
                        Completed Date: <strong className="text-blue-400">{job.completedDate}</strong>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                <span className="text-[11px] font-mono text-slate-500">
                  Escrow Status:{' '}
                  <strong className="text-emerald-400">
                    Service Deductions Held in Neutral Vault
                  </strong>
                </span>

                <div className="flex items-center gap-3">
                  {job.workStatus === 'ON_SITE' && (
                    <button
                      onClick={() => handleMarkCompleted(job)}
                      className="px-5 py-2 rounded-xl bg-blue-500 text-slate-950 text-xs font-bold hover:bg-blue-400 transition-all shadow-md shadow-blue-500/10 flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" /> Mark Work as Completed & Settle
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {filteredJobs.length === 0 && (
            <div className="p-12 text-center bg-slate-900/40 rounded-2xl border border-slate-800 text-slate-500 text-xs font-mono">
              No confirmed assignments found for this filter.
            </div>
          )}
        </div>
      )}
    </div>
  );
}