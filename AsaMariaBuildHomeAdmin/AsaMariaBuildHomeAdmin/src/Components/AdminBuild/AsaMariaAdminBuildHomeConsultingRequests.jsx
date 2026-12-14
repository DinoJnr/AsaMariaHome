import React, { useState, useEffect } from 'react';
import {
  ClipboardList,
  Download,
  UserCheck,
  Phone,
  Mail,
  Calendar,
  Search,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import {
  getAllAdminBuildProjectsApi,
  routeRequestToPartnerApi,
} from '../../api/buildConsultingApi/buildConsulting.api';

export function AsaMariaAdminBuildHomeConsultingRequests({ onMoveToPipeline }) {
  const [requests, setRequests] = useState([]);
  const [partners, setPartners] = useState([]);
  const [selectedPartner, setSelectedPartner] = useState({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await getAllAdminBuildProjectsApi();
        const allProjects = res?.data?.projects || [];
        setRequests(allProjects.filter((p) => p.status === 'Pending'));
        setPartners(res?.data?.partners || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleAssignPartner = async (project) => {
    const partnerId = selectedPartner[project._id];
    if (!partnerId) return;

    try {
      const res = await routeRequestToPartnerApi(project._id, partnerId);
      setRequests((prev) => prev.filter((r) => r._id !== project._id));
      if (onMoveToPipeline) onMoveToPipeline(res.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to assign partner.');
    }
  };

  const handleDownloadBriefPDF = (ticket) => {
    const briefText = `=== ASAMARIA BUILDHOME CLIENT BRIEF ===
Ticket ID: ${ticket.ticketId}
Date: ${new Date(ticket.createdAt).toLocaleDateString()}
Client Name: ${ticket.clientName}
Email: ${ticket.clientEmail}
Phone: ${ticket.clientPhone}
Building Specification: ${ticket.title} (${ticket.scope})
Target Location: ${ticket.siteAddress || ticket.targetLocation}
Estimated Budget: ₦${Number(ticket.userBudget || 0).toLocaleString()}
======================================`;
    const blob = new Blob([briefText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ticket.ticketId}_Client_Brief.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = requests.filter(
    (r) =>
      (r.clientName || '').toLowerCase().includes(search.toLowerCase()) ||
      (r.ticketId || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 flex items-center justify-center gap-2 text-xs">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading incoming build requests...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Consulting Request Intake</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review incoming booking tickets, download specification briefs, and route to partner engineering firms.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search request or ticket..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:ring-2 focus:ring-brand-600 outline-none"
          />
        </div>
      </div>

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200">
            <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-600">No pending consulting requests</p>
            <p className="text-[11px] text-slate-400">
              All intake tickets have been assigned to civil engineering partners.
            </p>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item._id}
              className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                    {item.ticketId}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">{item.clientName}</h3>
                </div>
                <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Opened:{' '}
                  {new Date(item.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                    Building Spec
                  </span>
                  <p className="font-bold text-slate-800">{item.title}</p>
                  <p className="text-slate-500 text-[11px]">
                    {item.siteAddress || item.targetLocation}
                  </p>
                </div>

                <div className="space-y-1 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                    Contact Detail
                  </span>
                  <p className="text-slate-700 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" /> {item.clientEmail}
                  </p>
                  <p className="text-slate-700 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" /> {item.clientPhone || 'N/A'}
                  </p>
                </div>

                <div className="space-y-1 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                    Target Budget
                  </span>
                  <p className="font-mono font-black text-emerald-600 text-sm">
                    ₦{Number(item.userBudget || 0).toLocaleString()}
                  </p>
                  <button
                    onClick={() => handleDownloadBriefPDF(item)}
                    className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-600 hover:text-brand-700"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Brief
                  </button>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-900 text-white p-4 rounded-2xl">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-brand-400" />
                  <span className="text-xs font-bold">Assign Partner Civil Engineer:</span>
                </div>

                <div className="flex items-center gap-3">
                  <select
                    value={selectedPartner[item._id] || ''}
                    onChange={(e) =>
                      setSelectedPartner({ ...selectedPartner, [item._id]: e.target.value })
                    }
                    className="bg-slate-800 border border-slate-700 text-xs text-white rounded-xl px-3 py-2 outline-none focus:border-brand-500"
                  >
                    <option value="">-- Choose Engineering Partner --</option>
                    {partners.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.companyName} ({p.contactPerson} • {p.regNumber})
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => handleAssignPartner(item)}
                    disabled={!selectedPartner[item._id]}
                    className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-bold transition-all flex items-center gap-1.5"
                  >
                    <span>Assign & Route</span> <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}