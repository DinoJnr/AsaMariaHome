import React, { useState, useEffect } from 'react';
import {
  FileText,
  Search,
  Filter,
  MapPin,
  Calendar,
  Building2,
  Layers,
  ChevronRight,
  Clock,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getPartnerWorkspaceProjectsApi } from '../../api/buildConsultingApi/buildConsulting.api';

export function AsaMariaConsultingRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [selectedBrief, setSelectedBrief] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await getPartnerWorkspaceProjectsApi();
        const all = res?.data?.projects || [];
        const consultingBriefs = all
          .filter((p) =>
            [
              'Partner Assigned & In Review',
              'Partner Quote Submitted',
              'Quotation Ready',
              'Accepted',
              'Under Construction',
            ].includes(p.status)
          )
          .map((p) => ({
            id: p.ticketId,
            mongoId: p._id,
            title: p.title,
            client: p.clientName,
            location: p.siteAddress || p.targetLocation || 'Location on file',
            category: (p.propertyType || 'Construction').replace(/_/g, ' '),
            scope: (p.scope || 'fresh_build').replace(/_/g, ' '),
            budget: Number(p.userBudget) || 0,
            timeline: p.timeline || 'Standard Schedule',
            architecturalPlan: p.architecturalPlan || 'partner_architect',
            submittedDate: p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '',
            status:
              p.status === 'Partner Assigned & In Review' ? 'Awaiting BOQ' : 'Quote Submitted',
            rawStatus: p.status,
            blueprintUrl: p.blueprintUrl || '',
          }));
        setRequests(consultingBriefs);
      } catch (err) {
        console.error('Failed to load partner consulting briefs:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filteredRequests = requests.filter((req) => {
    const matchesSearch =
      req.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = selectedFilter === 'All' || req.status === selectedFilter;
    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="p-16 text-center text-slate-400 flex items-center justify-center gap-2 text-xs font-mono">
        <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
        <span>Loading assigned client consulting briefs...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-400" />
            Client Consulting Requests
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Review client project briefs dispatched by AsaMaria Admin. Prepare and submit 3-tier BOQ estimates directly into the Admin Quotation Pipeline.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3.5 py-2 rounded-full bg-slate-950 border border-slate-700 text-xs font-mono text-slate-200">
            Assigned Briefs: <strong className="text-amber-400">{filteredRequests.length}</strong>
          </span>
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search brief title, ID, or location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-400 focus:border-amber-500 outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          {['All', 'Awaiting BOQ', 'Quote Submitted'].map((filter) => (
            <button
              key={filter}
              onClick={() => setSelectedFilter(filter)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedFilter === filter
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-slate-950 text-slate-300 border border-slate-800 hover:text-white'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {filteredRequests.length === 0 ? (
        <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-3xl text-xs text-slate-400 font-mono">
          No consulting requests assigned to your firm yet.
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className={`${selectedBrief ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-4`}>
            {filteredRequests.map((req) => (
              <div
                key={req.mongoId}
                onClick={() => setSelectedBrief(req)}
                className={`p-5 rounded-3xl border shadow-md transition-all cursor-pointer ${
                  selectedBrief?.mongoId === req.mongoId
                    ? 'bg-slate-900 border-amber-500 ring-2 ring-amber-500/30'
                    : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-mono text-slate-300 bg-slate-950 px-2.5 py-0.5 rounded-md border border-slate-800">
                    {req.id}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                      req.status === 'Awaiting BOQ'
                        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-white mb-2 leading-snug">{req.title}</h3>

                <div className="space-y-1.5 text-xs text-slate-300 mb-4">
                  <p className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="text-white font-medium">{req.client}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{req.location}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      Client Target Budget:{' '}
                      <strong className="text-emerald-400 font-mono">
                        ₦{req.budget.toLocaleString()}
                      </strong>
                    </span>
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-amber-400 font-semibold capitalize">
                    {req.scope}
                  </span>
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1 hover:text-amber-400">
                    Inspect Brief <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>

          {selectedBrief && (
            <div className="lg:col-span-7 bg-slate-900 border border-slate-800 shadow-lg rounded-3xl p-6 space-y-6 sticky top-20">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <span className="text-[10px] font-mono text-amber-400 font-bold uppercase">
                    Project Brief Specification
                  </span>
                  <h2 className="text-base font-bold text-white mt-0.5">{selectedBrief.title}</h2>
                </div>
                <button
                  onClick={() => setSelectedBrief(null)}
                  className="text-xs font-mono text-slate-300 hover:text-white px-3 py-1.5 rounded-lg bg-slate-800"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-400 block">Client Name</span>
                  <span className="font-bold text-white">{selectedBrief.client}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-400 block">Site Location</span>
                  <span className="font-bold text-white">{selectedBrief.location}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-400 block">Project Scope</span>
                  <span className="font-bold text-white capitalize">{selectedBrief.scope}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-400 block">Architectural Plan</span>
                  <span className="font-bold text-white capitalize">
                    {selectedBrief.architecturalPlan.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-amber-400" /> Ready for 3-Tier BOQ Preparation
                </div>

                <Link
                  to={`/quotation-pipeline?projectId=${selectedBrief.mongoId}`}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shadow-md flex items-center gap-2"
                >
                  <span>Generate 3-Tier BOQ Quote</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}