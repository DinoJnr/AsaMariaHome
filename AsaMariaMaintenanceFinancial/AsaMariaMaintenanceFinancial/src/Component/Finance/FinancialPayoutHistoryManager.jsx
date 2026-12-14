import React, { useState, useEffect, useCallback } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Calendar,
  Search,
  CheckCircle2,
  Mail,
  Users,
  UserCheck,
  RotateCcw,
} from 'lucide-react';
import { fetchOutwardTransactionsApi } from '../../api/financeApi/finance.api';

const NGN = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(amount || 0);

const TYPE_BADGES = {
  SHARED_COMPOUND: {
    label: 'Shared Compound Split',
    icon: Users,
    classes: 'bg-amber-100 text-amber-900 border-amber-200',
  },
  SINGLE_TENANT: {
    label: 'Single Tenant Damage',
    icon: UserCheck,
    classes: 'bg-rose-100 text-rose-900 border-rose-200',
  },
  CAUTION_REFUND: {
    label: 'Caution Fee Refund',
    icon: RotateCcw,
    classes: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  },
  DIRECT_DISBURSEMENT: {
    label: 'Direct Disbursement',
    icon: CheckCircle2,
    classes: 'bg-sky-100 text-sky-900 border-sky-200',
  },
};

export default function FinancialPayoutHistoryManager() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchOutwardTransactionsApi({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        type: typeFilter,
        search: searchQuery || undefined,
      });
      setTransactions(res.transactions || []);
    } catch (err) {
      console.error('Error loading outward transaction history:', err);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, typeFilter, searchQuery]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const totalGrossVolume = transactions.reduce((sum, t) => sum + t.grossInvoice, 0);
  const totalNetPaidOut = transactions.reduce((sum, t) => sum + t.providerNetPaid, 0);
  const totalPlatformFees = transactions.reduce((sum, t) => sum + t.platformFeeEarned, 0);

  const handleExportCSV = () => {
    const headers = [
      'Transaction ID',
      'Date',
      'Property',
      'Category',
      'Description',
      'Beneficiary Name',
      'Beneficiary Gmail',
      'Gross Invoice (NGN)',
      'Tenant Debited (+2.5%)',
      'Net Paid Out (-2.5%)',
      'AsaMaria Fee Earned (5%)',
      'Status',
    ];

    const rows = transactions.map((t) => [
      t.id,
      t.date,
      `"${t.propertyName}"`,
      t.deductionType,
      `"${t.description}"`,
      `"${t.providerName}"`,
      t.providerGmail,
      t.grossInvoice,
      t.tenantDebitedTotal,
      t.providerNetPaid,
      t.platformFeeEarned,
      t.status,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `AsaMaria_Outward_Payouts_${startDate || 'All'}_to_${endDate || 'Present'}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 font-sans pb-16">
      <header className="bg-stone-950 text-[#FAF8F5] border-b border-stone-800 px-6 lg:px-10 py-6 print:bg-white print:text-black print:border-b-2 print:border-black">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400 print:text-stone-700">
              AsaMaria Financial Audit & Disbursement Archive
            </p>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight mt-1">
              Outward Payout & Caution Deduction History
            </h1>
            <p className="text-stone-400 text-sm mt-1 print:text-stone-600">
              Complete audit log of every money paid out, caution deduction, and Gmail wallet settlement
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <button
              onClick={handleExportCSV}
              className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Excel / CSV
            </button>

            <button
              onClick={handleExportPDF}
              className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 transition cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              Print / Save PDF Statement
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-8">
        {/* Date & Category Filter Bar */}
        <section className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs print:hidden">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-amber-700" /> From Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm bg-[#FAF8F5]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-amber-700" /> To Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm bg-[#FAF8F5]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                Payout / Deduction Type
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm bg-[#FAF8F5]"
              >
                <option value="ALL">All Outward Transactions</option>
                <option value="SHARED_COMPOUND">Shared Compound Split</option>
                <option value="SINGLE_TENANT">Single Tenant Damage</option>
                <option value="CAUTION_REFUND">Caution Fee Refund</option>
                <option value="DIRECT_DISBURSEMENT">Direct Disbursement</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1 flex items-center gap-1">
                <Search className="w-3.5 h-3.5 text-stone-500" /> Search Property, Txn ID or Gmail
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Search TXN ID, property, or provider@gmail.com..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3.5 py-2 text-sm bg-[#FAF8F5]"
                />
                {(startDate || endDate || typeFilter !== 'ALL' || searchQuery) && (
                  <button
                    onClick={() => {
                      setStartDate('');
                      setEndDate('');
                      setTypeFilter('ALL');
                      setSearchQuery('');
                    }}
                    className="px-3 py-2 text-xs font-bold bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-xl shrink-0 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Filtered Period Totals */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Filtered Gross Invoice Volume ({transactions.length} Txns)
            </p>
            <p className="text-2xl font-extrabold text-stone-900 mt-2">{NGN(totalGrossVolume)}</p>
            <p className="text-xs text-stone-500 mt-1">
              {startDate || endDate
                ? `Period: ${startDate || 'Beginning'} to ${endDate || 'Present'}`
                : 'All recorded dates'}
            </p>
          </div>

          <div className="bg-white border border-emerald-200 rounded-2xl p-5 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              Net Funds Paid Out to Beneficiaries
            </p>
            <p className="text-2xl font-extrabold text-emerald-950 mt-2">{NGN(totalNetPaidOut)}</p>
            <p className="text-xs text-emerald-700 mt-1">
              Credited to distinct Gmail wallets & bank accounts
            </p>
          </div>

          <div className="bg-stone-900 text-white border border-stone-800 rounded-2xl p-5 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
              AsaMaria 2.5% + 2.5% Fee Revenue
            </p>
            <p className="text-2xl font-extrabold text-amber-300 mt-2">{NGN(totalPlatformFees)}</p>
            <p className="text-xs text-stone-400 mt-1">
              Combined 5.0% commission retained on service deductions
            </p>
          </div>
        </section>

        {/* Master Outward History Table */}
        <section className="bg-white border border-stone-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-6 border-b border-stone-200 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-stone-900">Outward Disbursement Ledger</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Showing {transactions.length} records
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-100/80 border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-600 font-bold">
                  <th className="py-3.5 px-5">Txn ID & Date</th>
                  <th className="py-3.5 px-5">Property & Work Description</th>
                  <th className="py-3.5 px-5">Deduction Type</th>
                  <th className="py-3.5 px-5">Credited Gmail Account</th>
                  <th className="py-3.5 px-5">Tenant Debited (+2.5%)</th>
                  <th className="py-3.5 px-5">Net Paid Out (-2.5%)</th>
                  <th className="py-3.5 px-5">Platform Fee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-stone-500 font-semibold">
                      Loading audit records...
                    </td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-stone-500">
                      No outward transactions found for the selected date range or filter.
                    </td>
                  </tr>
                ) : (
                  transactions.map((txn) => {
                    const badge = TYPE_BADGES[txn.deductionType] || TYPE_BADGES.DIRECT_DISBURSEMENT;
                    const BadgeIcon = badge.icon;

                    return (
                      <tr key={txn.id} className="hover:bg-[#FAF8F5] transition">
                        <td className="py-4 px-5">
                          <span className="font-mono font-bold text-stone-900">{txn.id}</span>
                          <p className="text-xs text-stone-500 mt-0.5">{txn.date}</p>
                        </td>

                        <td className="py-4 px-5">
                          <p className="font-bold text-stone-900">{txn.propertyName}</p>
                          <p className="text-xs text-stone-600 mt-0.5">{txn.description}</p>
                        </td>

                        <td className="py-4 px-5">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${badge.classes}`}
                          >
                            <BadgeIcon className="w-3 h-3" />
                            {badge.label}
                          </span>
                        </td>

                        <td className="py-4 px-5">
                          <p className="font-semibold text-stone-900">{txn.providerName}</p>
                          <p className="text-xs font-mono text-amber-800 flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3" />
                            {txn.providerGmail}
                          </p>
                        </td>

                        <td className="py-4 px-5 font-bold text-rose-800">
                          {NGN(txn.tenantDebitedTotal)}
                        </td>

                        <td className="py-4 px-5 font-extrabold text-emerald-900">
                          {NGN(txn.providerNetPaid)}
                        </td>

                        <td className="py-4 px-5 text-xs font-bold text-stone-700">
                          {NGN(txn.platformFeeEarned)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}