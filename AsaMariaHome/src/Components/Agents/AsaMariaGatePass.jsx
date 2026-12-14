import React, { useState } from 'react';
import { 
  ShieldCheck, 
  QrCode, 
  UserPlus, 
  Search, 
  Calendar, 
  Clock, 
  Building2, 
  MapPin, 
  Share2, 
  Copy, 
  CheckCircle2, 
  AlertCircle, 
  Phone, 
  User, 
  Plus, 
  X,
  Send,
  Check
} from 'lucide-react';
// import { AsaMariaHomeAgentSidebar } from './AsaMariaHomeAgentSidebar';

export function AsaMariaGatePass() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // New Gate Pass Form State
  const [newPass, setNewPass] = useState({
    visitorName: '',
    visitorPhone: '',
    propertyTitle: 'Luxury 4-Bedroom Duplex (Lekki Phase 1)',
    visitDate: '2026-09-16',
    visitTime: '14:30',
    accessType: 'Physical Inspection', // Physical Inspection | Valuation | Maintenance | Client Tour
    vehicleReg: '',
  });

  // Sample Visitors & Gate Passes Data
  const [passes, setPasses] = useState([
    {
      id: 'GP-8821',
      visitorName: 'Dr. Chidi Okafor',
      visitorPhone: '+234 803 123 4567',
      propertyTitle: 'Luxury 4-Bedroom Duplex',
      estateName: 'Chevron Cooperative Estate, Lekki',
      accessType: 'Physical Inspection',
      visitDate: '16 Sep 2026',
      visitTime: '02:30 PM',
      accessCode: 'AM-4920',
      status: 'Active', // Active | Checked-In | Expired | Revoked
      vehicleReg: 'KJA-492-AA',
      createdAt: '10 mins ago',
    },
    {
      id: 'GP-8822',
      visitorName: 'Amina Bello',
      visitorPhone: '+234 812 987 6543',
      propertyTitle: 'Modern Waterfront Apartment',
      estateName: 'Eko Atlantic Towers, VI',
      accessType: 'Escrow Sign-off',
      visitDate: '15 Sep 2026',
      visitTime: '10:00 AM',
      accessCode: 'AM-1088',
      status: 'Checked-In',
      vehicleReg: 'LSD-881-XY',
      createdAt: '2 hours ago',
    },
    {
      id: 'GP-8823',
      visitorName: 'Engr. Tunde Bakare',
      visitorPhone: '+234 701 444 8899',
      propertyTitle: 'Commercial Office Space',
      estateName: 'Ikeja GRA Business Park',
      accessType: 'Property Valuation',
      visitDate: '14 Sep 2026',
      visitTime: '11:15 AM',
      accessCode: 'AM-3021',
      status: 'Expired',
      vehicleReg: 'IKJ-221-BC',
      createdAt: '1 day ago',
    },
  ]);

  // Filter gate passes by search and status
  const filteredPasses = passes.filter((pass) => {
    const matchesSearch = pass.visitorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          pass.accessCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          pass.propertyTitle.toLowerCase().includes(searchTerm.toLowerCase());
    if (selectedStatus === 'All') return matchesSearch;
    return matchesSearch && pass.status === selectedStatus;
  });

  // Handle new gate pass submission
  const handleCreatePass = (e) => {
    e.preventDefault();
    const generatedCode = `AM-${Math.floor(1000 + Math.random() * 9000)}`;
    const created = {
      id: `GP-${Math.floor(8000 + Math.random() * 1000)}`,
      visitorName: newPass.visitorName,
      visitorPhone: newPass.visitorPhone,
      propertyTitle: newPass.propertyTitle,
      estateName: 'Lekki Phase 1 Estate Security',
      accessType: newPass.accessType,
      visitDate: newPass.visitDate,
      visitTime: newPass.visitTime,
      accessCode: generatedCode,
      status: 'Active',
      vehicleReg: newPass.vehicleReg || 'N/A',
      createdAt: 'Just now',
    };

    setPasses([created, ...passes]);
    setIsModalOpen(false);
    setNewPass({
      visitorName: '',
      visitorPhone: '',
      propertyTitle: 'Luxury 4-Bedroom Duplex (Lekki Phase 1)',
      visitDate: '2026-09-16',
      visitTime: '14:30',
      accessType: 'Physical Inspection',
      vehicleReg: '',
    });
  };

  // Copy Access Code helper
  const handleCopy = (code, id) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row font-sans">
      
      {/* AGENT SIDEBAR NAVIGATION */}
      {/* <AsaMariaHomeAgentSidebar /> */}

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 p-4 lg:p-8 pt-20 lg:pt-8 max-w-7xl mx-auto w-full space-y-6">
        
        {/* TOP HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-7 h-7 text-amber-400" />
              <span>Visitor Access & Gate Passes</span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Issue instant estate gate passes, QR access codes, and monitor visitor clearance for physical property inspections.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="py-2.5 px-4 bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white font-semibold rounded-xl text-xs sm:text-sm shadow-lg shadow-brand-500/20 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <UserPlus className="w-4 h-4" />
            <span>Generate Gate Pass</span>
          </button>
        </div>

        {/* CONTROLS: SEARCH & STATUS TABS */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900/60 p-3 rounded-2xl border border-slate-800/80">
          
          {/* SEARCH INPUT */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search visitor, access code, or estate..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand-500 transition-colors"
            />
          </div>

          {/* STATUS FILTER TABS */}
          <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto scrollbar-none pb-1 md:pb-0">
            {['All', 'Active', 'Checked-In', 'Expired'].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setSelectedStatus(status)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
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

        {/* GATE PASS CARDS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPasses.length > 0 ? (
            filteredPasses.map((pass) => (
              <div 
                key={pass.id}
                className="bg-slate-900/60 border border-slate-800/80 hover:border-slate-700/80 rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all"
              >
                {/* TOP ROW: VISITOR NAME & STATUS */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300 font-bold border border-slate-700">
                      <User className="w-5 h-5 text-brand-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-100">{pass.visitorName}</h3>
                      <p className="text-xs text-slate-400">{pass.visitorPhone}</p>
                    </div>
                  </div>

                  <span className={`text-[10px] px-2.5 py-1 rounded-full font-mono font-bold uppercase ${
                    pass.status === 'Active' 
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                      : pass.status === 'Checked-In'
                      ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                      : 'bg-slate-800 text-slate-500 border border-slate-700'
                  }`}>
                    {pass.status}
                  </span>
                </div>

                {/* PASS DETAILS BOX */}
                <div className="p-3 bg-slate-950/80 border border-slate-800/80 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Property:</span>
                    <span className="text-slate-200 font-semibold truncate max-w-[180px]">{pass.propertyTitle}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Estate / Location:</span>
                    <span className="text-slate-300 truncate max-w-[180px]">{pass.estateName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Date & Time:</span>
                    <span className="text-slate-300 font-mono">{pass.visitDate} • {pass.visitTime}</span>
                  </div>
                  {pass.vehicleReg && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Vehicle Reg:</span>
                      <span className="text-amber-400 font-mono font-bold">{pass.vehicleReg}</span>
                    </div>
                  )}
                </div>

                {/* ACCESS CODE & COPY / SHARE */}
                <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-500 font-mono uppercase block">Gate Access Code</span>
                    <span className="text-lg font-black font-mono text-emerald-400 tracking-wider">
                      {pass.accessCode}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(pass.accessCode, pass.id)}
                      className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
                      title="Copy Code"
                    >
                      {copiedId === pass.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                    <a
                      href={`https://wa.me/${pass.visitorPhone.replace(/[^0-9]/g, '')}?text=Hello%20${encodeURIComponent(pass.visitorName)},%20here%20is%20your%20Gate%20Pass%20Code%20for%20${encodeURIComponent(pass.propertyTitle)}:%20*${pass.accessCode}*.%20Date:%20${encodeURIComponent(pass.visitDate)}.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-lg transition-colors flex items-center gap-1 text-xs font-semibold"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>

              </div>
            ))
          ) : (
            <div className="col-span-full py-16 text-center bg-slate-900/30 border border-slate-800/60 rounded-2xl space-y-3">
              <QrCode className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm text-slate-400 font-medium">No visitor gate passes found.</p>
            </div>
          )}
        </div>

      </main>

      {/* GENERATE GATE PASS MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-6 space-y-5 shadow-2xl">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <QrCode className="w-5 h-5 text-brand-400" />
                <span>Generate Visitor Access Pass</span>
              </h2>
              <button 
                type="button" 
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white bg-slate-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePass} className="space-y-4">
              
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Visitor Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Dr. Chidi Okafor"
                  value={newPass.visitorName}
                  onChange={(e) => setNewPass({ ...newPass, visitorName: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-brand-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Visitor Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+234 803 000 0000"
                    value={newPass.visitorPhone}
                    onChange={(e) => setNewPass({ ...newPass, visitorPhone: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-brand-500"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Vehicle Registration (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. KJA-492-AA"
                    value={newPass.vehicleReg}
                    onChange={(e) => setNewPass({ ...newPass, vehicleReg: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Visit Date</label>
                  <input
                    type="date"
                    value={newPass.visitDate}
                    onChange={(e) => setNewPass({ ...newPass, visitDate: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-brand-500"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Visit Time</label>
                  <input
                    type="time"
                    value={newPass.visitTime}
                    onChange={(e) => setNewPass({ ...newPass, visitTime: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-brand-500"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Purpose of Entry</label>
                <select
                  value={newPass.accessType}
                  onChange={(e) => setNewPass({ ...newPass, accessType: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-brand-500"
                >
                  <option value="Physical Inspection">Physical Property Inspection</option>
                  <option value="Escrow Sign-off">Escrow Agreement Sign-off</option>
                  <option value="Property Valuation">Property Valuation</option>
                  <option value="Maintenance Work">Maintenance / Repairs</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 bg-brand-500 hover:bg-brand-400 text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-500/20"
                >
                  Issue Access Code
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}