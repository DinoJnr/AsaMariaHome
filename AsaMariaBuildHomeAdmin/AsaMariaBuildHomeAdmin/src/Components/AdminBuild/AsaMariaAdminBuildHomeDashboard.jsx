import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Clock,
  CheckCircle2,
  TrendingUp,
  Receipt,
  Eye,
  Search,
  X,
  Loader2,
} from 'lucide-react';
import { getAllAdminBuildProjectsApi } from '../../api/buildConsultingApi/buildConsulting.api';

export function AsaMariaAdminBuildHomeDashboard() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await getAllAdminBuildProjectsApi();
        setProjects(res?.data?.projects || []);
      } catch (err) {
        console.error('Failed to load BuildHome dashboard metrics:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const metrics = useMemo(() => {
    const pendingRequests = projects.filter((p) => p.status === 'Pending').length;
    const underConstruction = projects.filter((p) => p.status === 'Under Construction').length;
    const completedProjects = projects.filter((p) => p.status === 'Completed').length;

    const totalProjectValue = projects.reduce((sum, p) => {
      const direct = Number(p.evaluatedBudget || p.userBudget || 0);
      const feeRate = Number(p.serviceChargePercent || 12.5) / 100;
      return sum + direct * (1 + feeRate);
    }, 0);

    const ourProfitMargin = projects.reduce((sum, p) => {
      const direct = Number(p.evaluatedBudget || p.userBudget || 0);
      const feeRate = Number(p.serviceChargePercent || 12.5) / 100;
      return sum + direct * feeRate;
    }, 0);

    return {
      pendingRequests,
      underConstruction,
      completedProjects,
      totalProjectValue,
      ourProfitMargin,
    };
  }, [projects]);

  const transactions = useMemo(() => {
    return projects.flatMap((p) => {
      const direct = Number(p.evaluatedBudget || p.userBudget || 0);
      const feeRate = Number(p.serviceChargePercent || 12.5) / 100;
      const totalQuote = Math.round(direct * (1 + feeRate));

      return (p.transactions || []).map((tx) => ({
        txId: tx.txId,
        ticketId: p.ticketId,
        clientName: p.clientName,
        buildingType: p.title,
        stage: p.status,
        amountPaid: Number(tx.amount) || 0,
        totalQuote,
        paymentDate: tx.paidAt
          ? new Date(tx.paidAt).toISOString().split('T')[0]
          : '',
        status: tx.status || 'Verified Escrow Deposit',
        receiptRef: tx.receiptRef || tx.txId,
      }));
    });
  }, [projects]);

  const filteredTransactions = transactions.filter(
    (tx) =>
      tx.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.ticketId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.receiptRef.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 flex items-center justify-center gap-2 text-xs">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading BuildHome operational metrics...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">BuildHome Operations Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor pending requests, active construction progress, total capital value, and client transaction receipts.
          </p>
        </div>
        <div className="px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Live Operational Metrics
        </div>
      </div>

      {/* METRIC STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold text-slate-400 uppercase">Pending Requests</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">{metrics.pendingRequests}</p>
          <p className="text-[10px] text-amber-600 font-medium">Awaiting Consultation & Partner Review</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold text-slate-400 uppercase">Under Construction</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">{metrics.underConstruction}</p>
          <p className="text-[10px] text-blue-600 font-medium">Active Structural Engineering</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold text-slate-400 uppercase">Completed</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">{metrics.completedProjects}</p>
          <p className="text-[10px] text-emerald-600 font-medium">Fully Handed Over</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold text-slate-400 uppercase">Total Portfolio Value</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg font-black text-slate-900 font-mono">
            ₦{(metrics.totalProjectValue / 1000000).toFixed(1)}M
          </p>
          <p className="text-[10px] text-slate-500 font-mono">Gross Client Contracts</p>
        </div>

        <div className="bg-slate-900 text-white p-5 rounded-3xl shadow-md space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold text-brand-400 uppercase">AsaMaria Profit (12.5%)</span>
            <div className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg font-black text-white font-mono">
            ₦{(metrics.ourProfitMargin / 1000000).toFixed(2)}M
          </p>
          <p className="text-[10px] text-slate-400 font-mono">Verified Management Margin</p>
        </div>
      </div>

      {/* TRANSACTION RECEIPTS & ESCROW HISTORY */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-brand-600" /> Client Transaction History & Receipts
            </h2>
            <p className="text-xs text-slate-500">
              Read-only audit log of verified client payments processed through the payment portal.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search receipt # or client..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:ring-2 focus:ring-brand-600 outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[11px]">
              <tr>
                <th className="p-4">Receipt Ref & Date</th>
                <th className="p-4">Client Name & Ticket ID</th>
                <th className="p-4">Project Stage</th>
                <th className="p-4">Amount Deposited</th>
                <th className="p-4">Total Contract Value</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">View Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 text-xs">
                    No escrow deposit receipts recorded yet.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => (
                  <tr key={tx.txId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4 font-mono">
                      <span className="font-bold text-brand-600 block">{tx.receiptRef}</span>
                      <span className="text-[10px] text-slate-400">{tx.paymentDate}</span>
                    </td>

                    <td className="p-4">
                      <p className="font-bold text-slate-900">{tx.clientName}</p>
                      <span className="text-[10px] font-mono text-slate-400">
                        {tx.ticketId} • {tx.buildingType}
                      </span>
                    </td>

                    <td className="p-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                          tx.stage === 'Under Construction'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {tx.stage}
                      </span>
                    </td>

                    <td className="p-4 font-mono font-bold text-emerald-600">
                      ₦{tx.amountPaid.toLocaleString()}
                    </td>

                    <td className="p-4 font-mono font-medium text-slate-700">
                      ₦{tx.totalQuote.toLocaleString()}
                    </td>

                    <td className="p-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {tx.status}
                      </span>
                    </td>

                    <td className="p-4 text-right">
                      <button
                        onClick={() => setSelectedReceipt(tx)}
                        className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors inline-flex items-center gap-1 text-[11px] font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5 text-brand-600" /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* RECEIPT MODAL */}
      {selectedReceipt && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Official Payment Receipt</h3>
                <p className="text-xs text-slate-500 font-mono">{selectedReceipt.receiptRef}</p>
              </div>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="p-1 rounded-full hover:bg-slate-100 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 space-y-3 border border-slate-200 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">Client Name:</span>
                <span className="font-bold text-slate-900">{selectedReceipt.clientName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ticket Reference:</span>
                <span className="text-brand-600 font-bold">{selectedReceipt.ticketId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Date:</span>
                <span className="text-slate-700">{selectedReceipt.paymentDate}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-slate-900 font-bold">
                <span>Amount Deposited:</span>
                <span className="text-emerald-600">
                  ₦{selectedReceipt.amountPaid.toLocaleString()}
                </span>
              </div>
            </div>

            <button
              onClick={() => setSelectedReceipt(null)}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
            >
              Close Receipt Window
            </button>
          </div>
        </div>
      )}
    </div>
  );
}