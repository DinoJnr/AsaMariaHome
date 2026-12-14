import React, { useState } from 'react';
import { 
  Wrench, 
  CheckCircle2, 
  XCircle, 
  UserCheck, 
  Clock, 
  AlertCircle, 
  User, 
  MapPin, 
  Phone, 
  Mail, 
  DollarSign, 
  ShieldCheck, 
  Search, 
  Filter, 
  ArrowRight,
  Home,
  Check
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function AsaMariaMaintenanceRequests() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('ALL'); // ALL, PENDING, ACCEPTED, REJECTED
  const [searchQuery, setSearchQuery] = useState('');

  // Sample Maintenance Requests Data with Full Caution Fee Financials
  const [requests, setRequests] = useState([
    {
      id: 'REQ-2026-101',
      tenantName: 'Engr. David Adeleke',
      tenantEmail: 'd.adeleke@gmail.com',
      tenantPhone: '+234 803 111 2233',
      propertyAddress: 'Flat 3B, Luxury Court, Lekki Phase 1, Lagos',
      rentalType: 'Full Year House Rent',
      initialCautionFee: 500000,
      totalDeductionsToDate: 150000,
      remainingCautionBalance: 350000,
      issueCategory: 'Electrical Circuit & Lighting Fault',
      urgency: 'HIGH',
      description: 'Main circuit breaker keeps tripping when air conditioner is turned on in master bedroom. Master bedroom lights flickering.',
      dateSubmitted: '2026-09-18 10:30',
      status: 'PENDING_ACCEPTANCE' // PENDING_ACCEPTANCE, ACCEPTED, REJECTED
    },
    {
      id: 'REQ-2026-102',
      tenantName: 'Mrs. Amina Bello',
      tenantEmail: 'a.bello@yahoo.com',
      tenantPhone: '+234 802 999 8877',
      propertyAddress: 'Duplex 7, Royal Palm Estate, Ikeja GRA, Lagos',
      rentalType: 'Full Year House Rent',
      initialCautionFee: 600000,
      totalDeductionsToDate: 100000,
      remainingCautionBalance: 500000,
      issueCategory: 'Plumbing & Kitchen Pipe Leakage',
      urgency: 'URGENT',
      description: 'Under-sink pipe leakage in kitchen damaging cabinet base. Needs urgent pipe replacement and sealant work.',
      dateSubmitted: '2026-09-19 14:15',
      status: 'PENDING_ACCEPTANCE'
    },
    {
      id: 'REQ-2026-098',
      tenantName: 'Dr. Samuel Okafor',
      tenantEmail: 's.okafor@healthnet.ng',
      tenantPhone: '+234 805 444 3322',
      propertyAddress: 'Apartment 12A, Marina Heights, Victoria Island, Lagos',
      rentalType: 'Full Year House Rent',
      initialCautionFee: 450000,
      totalDeductionsToDate: 50000,
      remainingCautionBalance: 400000,
      issueCategory: 'Water Heater & Plumbing Fault',
      urgency: 'MEDIUM',
      description: 'Master bathroom water heater failing to generate hot water. Circuit indicator remains unlit.',
      dateSubmitted: '2026-09-15 09:00',
      status: 'ACCEPTED'
    }
  ]);

  // Handle Accept Action
  const handleAcceptRequest = (id) => {
    setRequests(prev => prev.map(r => {
      if (r.id === id) {
        return { ...r, status: 'ACCEPTED' };
      }
      return r;
    }));
  };

  // Handle Reject Action
  const handleRejectRequest = (id) => {
    setRequests(prev => prev.map(r => {
      if (r.id === id) {
        return { ...r, status: 'REJECTED' };
      }
      return r;
    }));
  };

  const filteredRequests = requests.filter(r => {
    const matchesFilter = activeFilter === 'ALL' || 
                          (activeFilter === 'PENDING' && r.status === 'PENDING_ACCEPTANCE') ||
                          (activeFilter === 'ACCEPTED' && r.status === 'ACCEPTED') ||
                          (activeFilter === 'REJECTED' && r.status === 'REJECTED');
    const matchesSearch = r.tenantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.propertyAddress.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.issueCategory.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6 text-slate-100 font-sans">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <Wrench className="w-4 h-4" />
            <span>AsaMaria Property Care • Tenant Service Desk</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Maintenance Requests</h1>
          <p className="text-xs text-slate-400 mt-1">
            Review reported property faults, audit caution fee balances, and accept requests to transition them to the <span className="text-amber-400 font-semibold">Assign Service Agent</span> pipeline.
          </p>
        </div>

        {/* STATUS COUNTERS */}
        <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 text-xs">
          <button
            onClick={() => setActiveFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-all ${activeFilter === 'ALL' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            All ({requests.length})
          </button>
          <button
            onClick={() => setActiveFilter('PENDING')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-all ${activeFilter === 'PENDING' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            Pending ({requests.filter(r => r.status === 'PENDING_ACCEPTANCE').length})
          </button>
          <button
            onClick={() => setActiveFilter('ACCEPTED')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-all ${activeFilter === 'ACCEPTED' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            Accepted ({requests.filter(r => r.status === 'ACCEPTED').length})
          </button>
        </div>
      </div>

      {/* CONTROLS: SEARCH & INFO */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-center bg-slate-900/50 p-3 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search by Tenant, Address or Issue..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
          />
        </div>
        <div className="text-xs font-mono text-slate-500 text-right w-full sm:w-auto">
          Showing {filteredRequests.length} maintenance requests
        </div>
      </div>

      {/* REQUESTS LIST */}
      <div className="grid grid-cols-1 gap-4">
        {filteredRequests.map((req) => (
          <div 
            key={req.id}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all space-y-4"
          >
            {/* TOP BAR */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 font-mono text-[11px] font-bold text-amber-400">
                  {req.id}
                </span>
                <div>
                  <h3 className="font-bold text-base text-white">{req.issueCategory}</h3>
                  <span className="text-[10px] font-mono text-slate-500">Submitted on: {req.dateSubmitted}</span>
                </div>
              </div>

              {/* STATUS & URGENCY BADGES */}
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  req.urgency === 'URGENT' || req.urgency === 'HIGH' 
                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse' 
                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                }`}>
                  {req.urgency} URGENCY
                </span>

                {req.status === 'PENDING_ACCEPTANCE' && (
                  <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Action Required: Decision Pending
                  </span>
                )}
                {req.status === 'ACCEPTED' && (
                  <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accepted & Ready for Partner Assignment
                  </span>
                )}
                {req.status === 'REJECTED' && (
                  <span className="px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-1.5">
                    <XCircle className="w-3.5 h-3.5" /> Request Declined
                  </span>
                )}
              </div>
            </div>

            {/* DETAILS GRID: TENANT INFO, ADDRESS & CAUTION FEE BALANCE BREAKDOWN */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
              {/* TENANT & PROPERTY ADDRESS */}
              <div className="space-y-2 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <span className="text-slate-500 font-mono text-[10px] uppercase block">Tenant & House Location</span>
                <p className="font-bold text-white flex items-center gap-1.5 text-sm">
                  <User className="w-4 h-4 text-amber-400 shrink-0" /> {req.tenantName}
                </p>
                <p className="text-slate-300 flex items-start gap-1.5 leading-relaxed">
                  <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" /> {req.propertyAddress}
                </p>
                <div className="pt-1 text-[11px] font-mono text-slate-400 flex items-center gap-3">
                  <span className="flex items-center gap-1"><Phone className="w-3 h-3 text-amber-400" /> {req.tenantPhone}</span>
                </div>
              </div>

              {/* PROBLEM / FAULT DESCRIPTION */}
              <div className="space-y-2 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <span className="text-slate-500 font-mono text-[10px] uppercase block">Reported Maintenance Fault</span>
                <p className="text-slate-200 leading-relaxed font-sans text-xs">
                  "{req.description}"
                </p>
                <span className="text-[10px] text-amber-400 font-mono block">Scope: {req.rentalType}</span>
              </div>

              {/* FINANCIALS: INITIAL CAUTION FEE, DEDUCTIONS, REMAINING BALANCE */}
              <div className="space-y-2 bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-col justify-between">
                <div>
                  <span className="text-slate-500 font-mono text-[10px] uppercase block">Caution Fee Escrow Ledger</span>
                  
                  <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-800/80">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Initial Caution Fee:</span>
                      <p className="font-mono font-semibold text-slate-300">{formatCurrency(req.initialCautionFee)}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Deductions To-Date:</span>
                      <p className="font-mono font-semibold text-rose-400">{formatCurrency(req.totalDeductionsToDate)}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-500/10 p-2.5 rounded-lg border border-emerald-500/20 flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-emerald-300">Remaining Balance:</span>
                  <span className="font-mono font-extrabold text-emerald-400 text-sm">
                    {formatCurrency(req.remainingCautionBalance)}
                  </span>
                </div>
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
              <p className="text-[11px] font-mono text-slate-500">
                Service Pool Secured by AsaMaria Caution Escrow
              </p>

              <div className="flex items-center gap-3">
                {req.status === 'PENDING_ACCEPTANCE' && (
                  <>
                    <button
                      onClick={() => handleRejectRequest(req.id)}
                      className="px-4 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold hover:bg-rose-500/20 transition-all flex items-center gap-1.5"
                    >
                      <XCircle className="w-4 h-4" /> Decline
                    </button>
                    <button
                      onClick={() => handleAcceptRequest(req.id)}
                      className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 transition-all shadow-md shadow-amber-500/10 flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" /> Accept Maintenance Request
                    </button>
                  </>
                )}

                {req.status === 'ACCEPTED' && (
                  <button
                    onClick={() => navigate('/assign')}
                    className="px-5 py-2 rounded-xl bg-blue-500 text-slate-950 text-xs font-bold hover:bg-blue-400 transition-all shadow-md shadow-blue-500/10 flex items-center gap-1.5"
                  >
                    <UserCheck className="w-4 h-4" /> Proceed to Assign Partner Agent <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {filteredRequests.length === 0 && (
          <div className="p-12 text-center bg-slate-900/40 rounded-2xl border border-slate-800 text-slate-500 text-xs font-mono">
            No maintenance requests match your filter.
          </div>
        )}
      </div>
    </div>
  );
}