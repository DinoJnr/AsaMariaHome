import React, { useState, useEffect } from 'react';
import {
  Mail,
  Send,
  Search,
  CheckCircle2,
  User,
  Phone,
  Inbox,
} from 'lucide-react';
import {
  getAdminPropertyCareOverviewApi,
  replyContactInquiryApi,
} from '../../api/maintenance/maintenance.api';

export function AsaMariaContactInquiryConsole() {
  const [activeTab, setActiveTab] = useState('PENDING'); // PENDING or SORTED
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadInquiries = async () => {
    try {
      setLoading(true);
      const res = await getAdminPropertyCareOverviewApi();
      const mapped = (res.inquiries || []).map((inq) => ({
        _id: inq._id,
        id: inq.inquiryId || inq._id,
        name: inq.name,
        email: inq.email,
        phone: inq.phone || 'N/A',
        propertyType: inq.propertyType || 'General Inquiry',
        budget: inq.budget || 'N/A',
        location: inq.location || 'N/A',
        message: inq.message,
        dateSubmitted: new Date(inq.createdAt).toLocaleString(),
        status: inq.status || 'PENDING',
        replyHistory: inq.replyHistory || [],
      }));
      setInquiries(mapped);
    } catch (err) {
      console.error('Failed to load contact inquiries:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInquiries();
  }, []);

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!selectedInquiry || !replyMessage.trim()) return;

    try {
      setIsSending(true);
      const res = await replyContactInquiryApi(selectedInquiry._id, replyMessage.trim());
      const updated = res.inquiry;

      setInquiries((prev) =>
        prev.map((item) =>
          item._id === selectedInquiry._id
            ? {
                ...item,
                status: 'SORTED',
                replyHistory: updated?.replyHistory || [
                  ...item.replyHistory,
                  {
                    date: new Date().toLocaleString(),
                    sender: 'AsaMaria Desk Marketer',
                    text: replyMessage.trim(),
                  },
                ],
              }
            : item
        )
      );

      setSelectedInquiry((prev) => ({
        ...prev,
        status: 'SORTED',
        replyHistory: updated?.replyHistory || prev.replyHistory,
      }));
      setReplyMessage('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send reply.');
    } finally {
      setIsSending(false);
    }
  };

  const filteredInquiries = inquiries.filter((item) => {
    const matchesTab = item.status === activeTab;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      item.name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q) ||
      item.propertyType.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  const pendingCount = inquiries.filter((i) => i.status === 'PENDING').length;
  const sortedCount = inquiries.filter((i) => i.status === 'SORTED').length;

  return (
    <div className="space-y-6 text-slate-100 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <Mail className="w-4 h-4" />
            <span>AsaMaria Property Care • Support & Lead Center</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Contact Inquiries Console</h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage incoming property leads and tenant questions. Dispatch email responses to mark inquiries as{' '}
            <span className="text-emerald-400 font-semibold">Sorted</span>.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 text-xs">
          <button
            onClick={() => {
              setActiveTab('PENDING');
              setSelectedInquiry(null);
            }}
            className={`px-4 py-2 rounded-xl font-medium flex items-center gap-2 transition-all ${
              activeTab === 'PENDING'
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Inbox className="w-4 h-4 text-amber-400" />
            Pending Inquiries ({pendingCount})
          </button>

          <button
            onClick={() => {
              setActiveTab('SORTED');
              setSelectedInquiry(null);
            }}
            className={`px-4 py-2 rounded-xl font-medium flex items-center gap-2 transition-all ${
              activeTab === 'SORTED'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Sorted & Replied ({sortedCount})
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-between items-center bg-slate-900/50 p-3 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search Name, Email, Location or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
          />
        </div>
        <div className="text-xs font-mono text-slate-500 text-right w-full sm:w-auto">
          Showing {filteredInquiries.length} {activeTab.toLowerCase()} inquiries
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-xs font-mono text-slate-400">
          Loading contact inquiries...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {filteredInquiries.map((item) => (
              <div
                key={item._id}
                onClick={() => setSelectedInquiry(item)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all space-y-3 ${
                  selectedInquiry?._id === item._id
                    ? 'bg-slate-900 border-amber-500/50 shadow-md shadow-amber-500/5'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-[10px] font-bold">
                    {item.id}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">{item.dateSubmitted}</span>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-amber-400" /> {item.name}
                  </h4>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">{item.email}</p>
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono pt-1 border-t border-slate-800/80">
                  <span className="text-slate-300 font-semibold">{item.propertyType}</span>
                  <span className="text-amber-400">{item.budget}</span>
                </div>
              </div>
            ))}

            {filteredInquiries.length === 0 && (
              <div className="p-10 text-center bg-slate-900/40 rounded-2xl border border-slate-800 text-slate-500 text-xs font-mono">
                No {activeTab.toLowerCase()} inquiries found.
              </div>
            )}
          </div>

          <div className="lg:col-span-7">
            {selectedInquiry ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-mono text-[11px] font-bold">
                        {selectedInquiry.id}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {selectedInquiry.dateSubmitted}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-white mt-1">{selectedInquiry.name}</h2>
                    <p className="text-xs font-mono text-slate-400 flex items-center gap-1 mt-0.5">
                      <Mail className="w-3.5 h-3.5 text-amber-400" /> {selectedInquiry.email} •{' '}
                      <Phone className="w-3 h-3 text-slate-500" /> {selectedInquiry.phone}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1.5 rounded-full text-xs font-mono font-bold self-start sm:self-auto ${
                      selectedInquiry.status === 'SORTED'
                        ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                        : 'bg-amber-500/10 border border-amber-500/30 text-amber-400'
                    }`}
                  >
                    {selectedInquiry.status === 'SORTED'
                      ? '✓ Marked as Sorted'
                      : '• Action Required'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                    <span className="text-slate-500 text-[10px] uppercase block">
                      Property Category
                    </span>
                    <p className="font-bold text-white mt-0.5">{selectedInquiry.propertyType}</p>
                  </div>
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                    <span className="text-slate-500 text-[10px] uppercase block">Budget Range</span>
                    <p className="font-bold text-amber-400 mt-0.5">{selectedInquiry.budget}</p>
                  </div>
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                    <span className="text-slate-500 text-[10px] uppercase block">
                      Preferred Location
                    </span>
                    <p className="font-bold text-slate-200 mt-0.5">{selectedInquiry.location}</p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-mono text-slate-400 uppercase font-bold">
                    User Requirements & Message:
                  </span>
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-line">
                    "{selectedInquiry.message}"
                  </div>
                </div>

                {selectedInquiry.replyHistory.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <span className="text-xs font-mono text-emerald-400 uppercase font-bold">
                      Dispatched Email Replies:
                    </span>
                    <div className="space-y-2">
                      {selectedInquiry.replyHistory.map((rep, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs space-y-1"
                        >
                          <div className="flex justify-between items-center text-[10px] font-mono text-emerald-400 font-bold">
                            <span>{rep.sender}</span>
                            <span>{rep.date}</span>
                          </div>
                          <p className="text-slate-200 font-sans leading-relaxed">{rep.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <form
                  onSubmit={handleSendReply}
                  className="space-y-3 pt-4 border-t border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-mono text-slate-300 font-bold flex items-center gap-1.5">
                      <Send className="w-3.5 h-3.5 text-amber-400" />
                      Reply via Email (Delivers directly to {selectedInquiry.email})
                    </label>
                    <span className="text-[10px] font-mono text-slate-500">
                      Auto-moves to "Sorted" upon dispatch
                    </span>
                  </div>

                  <textarea
                    rows={4}
                    required
                    placeholder={`Write official reply to ${selectedInquiry.name}...`}
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500/50 leading-relaxed font-sans"
                  />

                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="submit"
                      disabled={isSending}
                      className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shadow-md shadow-amber-500/10 flex items-center gap-2 disabled:opacity-50"
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {isSending ? 'Dispatching Mail...' : 'Send Reply & Mark as Sorted'}
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="p-12 text-center bg-slate-900/40 rounded-2xl border border-slate-800 text-slate-500 text-xs font-mono">
                Select an inquiry card from the left panel to read details and send a reply.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}