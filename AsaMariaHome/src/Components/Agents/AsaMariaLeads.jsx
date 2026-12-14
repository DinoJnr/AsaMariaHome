import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  MessageSquare, 
  Phone, 
  Send, 
  X, 
  Loader2,
  Calendar
} from 'lucide-react';
import { 
  getAgentInspectionsApi, 
  updateInspectionStatusApi, 
  replyToInspectionApi 
} from '../../api/users/Inspections.api';

export function AsaMariaLeads() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedLead, setSelectedLead] = useState(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [submittingReply, setSubmittingReply] = useState(false);
  const [leads, setLeads] = useState([]);

  useEffect(() => {
    fetchAgentLeads();
  }, []);

  const fetchAgentLeads = async () => {
    try {
      setLoading(true);
      const res = await getAgentInspectionsApi();
      const rawData = res.data || res || [];

      const mapped = rawData.map((item) => ({
        id: item._id || item.id,
        inspectionId: item.inspectionId || `INSP-${item._id?.slice(-4)}`,
        clientName: item.client?.name || 'Prospective Client',
        email: item.client?.email || 'N/A',
        phone: item.client?.phone || 'N/A',
        propertyTitle: item.property?.title || 'Property Listing',
        propertyPrice: item.property?.formattedPrice || (item.property?.price ? `₦${Number(item.property.price).toLocaleString()}` : 'N/A'),
        propertyImage: item.property?.images?.[0] || item.property?.image || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=300&q=80',
        status: item.status || 'New',
        message: item.message || 'Client scheduled a property inspection.',
        inquiryType: item.inquiryType || 'Physical Inspection',
        createdAt: new Date(item.createdAt || Date.now()).toLocaleDateString(),
        notes: item.notes || ''
      }));

      setLeads(mapped);
    } catch (err) {
      console.error('Failed to fetch inspection leads:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch = lead.clientName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          lead.propertyTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          lead.phone.includes(searchTerm);
    if (selectedStatus === 'All') return matchesSearch;
    return matchesSearch && lead.status === selectedStatus;
  });

  const handleUpdateStatus = async (leadId, newStatus) => {
    try {
      await updateInspectionStatusApi(leadId, { status: newStatus });
      setLeads((prev) => 
        prev.map((item) => item.id === leadId ? { ...item, status: newStatus } : item)
      );
      if (selectedLead && selectedLead.id === leadId) {
        setSelectedLead((prev) => ({ ...prev, status: newStatus }));
      }
    } catch (err) {
      console.error('Failed to update inspection status:', err);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyMessage.trim() || !selectedLead) return;
    
    try {
      setSubmittingReply(true);
      await replyToInspectionApi(selectedLead.id, { message: replyMessage.trim() });
      
      handleUpdateStatus(selectedLead.id, 'In Progress');
      setReplyMessage('');
      alert(`Reply sent to ${selectedLead.clientName}`);
    } catch (err) {
      alert('Failed to send reply. Please try again.');
    } finally {
      setSubmittingReply(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <main className="flex-1 p-4 lg:p-8 pt-20 lg:pt-8 max-w-7xl mx-auto w-full space-y-6">
        
        {/* TOP HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <Calendar className="w-7 h-7 text-brand-400" />
              <span>Inspection Leads & Inquiries</span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Manage prospective buyers and scheduled property inspections submitted from the marketplace.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono bg-brand-500/10 text-brand-400 border border-brand-500/20 px-3 py-1.5 rounded-xl font-bold">
              {leads.filter((l) => l.status === 'New').length} New Inspection Requests
            </span>
          </div>
        </div>

        {/* SEARCH & FILTERS */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900/60 p-3 rounded-2xl border border-slate-800/80">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search client, phone, or listing..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand-500 transition-colors"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto scrollbar-none pb-1 md:pb-0">
            {['All', 'New', 'In Progress', 'Scheduled', 'Closed'].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setSelectedStatus(status)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  selectedStatus === status
                    ? 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* LEADS GRID */}
        {loading ? (
          <div className="py-20 flex items-center justify-center">
            <Loader2 className="w-7 h-7 text-brand-500 animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            <div className={`space-y-3 ${selectedLead ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
              {filteredLeads.length > 0 ? (
                filteredLeads.map((lead) => {
                  const isSelected = selectedLead?.id === lead.id;

                  return (
                    <div
                      key={lead.id}
                      onClick={() => setSelectedLead(lead)}
                      className={`p-4 bg-slate-900/60 border rounded-2xl cursor-pointer transition-all hover:border-slate-700/80 ${
                        isSelected 
                          ? 'border-brand-500 bg-slate-900/90 shadow-lg shadow-brand-500/5' 
                          : 'border-slate-800/80'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <img 
                            src={lead.propertyImage} 
                            alt={lead.propertyTitle} 
                            className="w-14 h-14 rounded-xl object-cover border border-slate-800 shrink-0"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-slate-100">{lead.clientName}</h3>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                                lead.status === 'New'
                                  ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse'
                                  : lead.status === 'In Progress'
                                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                  : lead.status === 'Scheduled'
                                  ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                                  : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              }`}>
                                {lead.status}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5 truncate">{lead.propertyTitle}</p>
                            <p className="text-xs font-bold text-amber-400 mt-0.5">{lead.propertyPrice}</p>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between text-right gap-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/60">
                          <span className="text-[10px] font-mono text-slate-500">{lead.createdAt}</span>
                          <span className="text-[11px] font-medium bg-slate-800 text-slate-300 px-2 py-0.5 rounded-md">
                            {lead.inquiryType}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 p-2.5 bg-slate-950/60 border border-slate-800/60 rounded-xl text-xs text-slate-300 line-clamp-2">
                        "{lead.message}"
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-16 text-center bg-slate-900/30 border border-slate-800/60 rounded-2xl space-y-3">
                  <Users className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-sm text-slate-400 font-medium">No client inspection requests found.</p>
                </div>
              )}
            </div>

            {/* DETAILED LEAD DRAWER */}
            {selectedLead && (
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-5 sticky top-20">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                  <div>
                    <h2 className="text-base font-bold text-slate-100">{selectedLead.clientName}</h2>
                    <p className="text-xs text-slate-400">{selectedLead.inquiryType}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedLead(null)}
                    className="p-1 text-slate-400 hover:text-white bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`tel:${selectedLead.phone}`}
                    className="py-2 px-3 bg-slate-800 hover:bg-slate-700/80 text-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Call Client</span>
                  </a>
                  <a
                    href={`https://wa.me/${selectedLead.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Update Lead Status</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {['New', 'In Progress', 'Scheduled', 'Closed'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleUpdateStatus(selectedLead.id, st)}
                        className={`py-1.5 px-2 text-[11px] font-medium rounded-lg transition-all cursor-pointer ${
                          selectedLead.status === st 
                            ? 'bg-brand-500 text-white font-bold' 
                            : 'bg-slate-950 text-slate-400 hover:bg-slate-800'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2">
                  <p className="text-[10px] font-mono text-slate-500 uppercase">Inquired Property</p>
                  <div className="flex items-center gap-2.5">
                    <img src={selectedLead.propertyImage} alt="" className="w-10 h-10 rounded-lg object-cover" />
                    <div className="truncate">
                      <p className="text-xs font-bold text-slate-200 truncate">{selectedLead.propertyTitle}</p>
                      <p className="text-[11px] text-amber-400 font-mono font-bold">{selectedLead.propertyPrice}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Client Note / Request</p>
                  <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
                    "{selectedLead.message}"
                  </p>
                </div>

                <form onSubmit={handleSendReply} className="space-y-2 pt-2 border-t border-slate-800/80">
                  <textarea
                    rows="3"
                    placeholder="Type a reply or send an inspection time proposal..."
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-brand-500"
                  />
                  <button
                    type="submit"
                    disabled={submittingReply}
                    className="w-full py-2 bg-brand-500 hover:bg-brand-400 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submittingReply ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>Send Response</span>
                  </button>
                </form>
              </div>
            )}

          </div>
        )}

      </main>
    </div>
  );
}