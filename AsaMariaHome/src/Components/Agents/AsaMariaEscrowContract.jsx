import React, { useState } from 'react';
import { 
  ShieldCheck, 
  FileText, 
  Lock, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Download, 
  Eye, 
  Search, 
  ArrowUpRight, 
  Building2, 
  UserCheck, 
  ChevronRight,
  FileCode,
  DollarSign,
  X
} from 'lucide-react';
// import { AsaMariaHomeAgentSidebar } from './AsaMariaHomeAgentSidebar';

export function AsaMariaEscrowContract() {
  const [activeTab, setActiveTab] = useState('escrow'); // 'escrow' | 'contracts'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  // Escrow Transactions Data (in ₦ Naira)
  const [escrowList, setEscrowList] = useState([
    {
      id: 'ESC-9082',
      propertyTitle: 'Luxury 4-Bedroom Duplex',
      location: 'Lekki Phase 1, Lagos',
      buyerName: 'Dr. Chidi Okafor',
      sellerName: 'Prime Properties Nigeria Ltd',
      amountInEscrow: '₦350,000,000',
      depositPaid: '₦35,000,000 (10%)',
      status: 'Funds Held', // Funds Held | Inspection Clearance | Milestone Released | Completed
      inspectionStatus: 'Approved by Buyer',
      titleVerification: 'Governor’s Consent Verified',
      contractSigned: true,
      lastUpdated: 'Today at 02:15 PM'
    },
    {
      id: 'ESC-9083',
      propertyTitle: 'Modern Waterfront Apartment',
      location: 'Victoria Island, Lagos',
      buyerName: 'Amina Bello',
      sellerName: 'Eko Atlantic Developments',
      amountInEscrow: '₦12,000,000',
      depositPaid: '₦12,000,000 (100%)',
      status: 'Inspection Clearance',
      inspectionStatus: 'Pending Physical Review',
      titleVerification: 'C of O Confirmed',
      contractSigned: true,
      lastUpdated: 'Yesterday'
    },
    {
      id: 'ESC-9084',
      propertyTitle: 'Commercial Office Space',
      location: 'Ikeja GRA, Lagos',
      buyerName: 'Tunde Bakare',
      sellerName: 'Bayo Commercial Realty',
      amountInEscrow: '₦450,000,000',
      depositPaid: '₦45,000,000 (10%)',
      status: 'Awaiting Deposit',
      inspectionStatus: 'Scheduled',
      titleVerification: 'Deed of Assignment Pending',
      contractSigned: false,
      lastUpdated: '3 days ago'
    }
  ]);

  // Contracts & Legal Documents
  const contractsList = [
    {
      id: 'DOC-101',
      title: 'Deed of Assignment - Lekki Phase 1',
      parties: 'Dr. Chidi Okafor / Prime Properties',
      type: 'Deed of Assignment',
      status: 'Fully Executed',
      dateSigned: '14 Sep 2026',
      fileSize: '2.4 MB'
    },
    {
      id: 'DOC-102',
      title: 'Tenancy Escrow Agreement - VI Apartment',
      parties: 'Amina Bello / Eko Atlantic',
      type: 'Escrow Contract',
      status: 'Pending Buyer Signature',
      dateSigned: 'Awaiting',
      fileSize: '1.8 MB'
    },
    {
      id: 'DOC-103',
      title: 'Contract of Sale - Ikeja Commercial',
      parties: 'Tunde Bakare / Bayo Realty',
      type: 'Contract of Sale',
      status: 'Draft Stage',
      dateSigned: 'Awaiting',
      fileSize: '3.1 MB'
    }
  ];

  const filteredEscrow = escrowList.filter(item => 
    item.propertyTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.buyerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row font-sans">
      
      {/* AGENT SIDEBAR NAVIGATION */}
      {/* <AsaMariaHomeAgentSidebar /> */}

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 p-4 lg:p-8 pt-20 lg:pt-8 max-w-7xl mx-auto w-full space-y-6">
        
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-7 h-7 text-emerald-400" />
              <span>Escrow & Contracts</span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Monitor secure bank-grade escrow vaults, title verifications, and digital legal signatures.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> Secured by Central Bank Escrow Regulations
            </span>
          </div>
        </div>

        {/* NAVIGATION TABS & SEARCH */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900/60 p-3 rounded-2xl border border-slate-800/80">
          
          {/* TAB BUTTONS */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab('escrow')}
              className={`flex-1 md:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                activeTab === 'escrow'
                  ? 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
                  : 'bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Escrow Vaults</span>
            </button>
            
            <button
              type="button"
              onClick={() => setActiveTab('contracts')}
              className={`flex-1 md:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                activeTab === 'contracts'
                  ? 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
                  : 'bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Legal Contracts</span>
            </button>
          </div>

          {/* SEARCH INPUT */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search by buyer or property..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand-500 transition-colors"
            />
          </div>
        </div>

        {/* ESCROW VAULTS TAB CONTENT */}
        {activeTab === 'escrow' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {/* ESCROW TRANSACTIONS LIST */}
            <div className={`space-y-4 ${selectedTransaction ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
              {filteredEscrow.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedTransaction(item)}
                  className={`p-5 bg-slate-900/60 border rounded-2xl cursor-pointer transition-all hover:border-slate-700/80 ${
                    selectedTransaction?.id === item.id 
                      ? 'border-emerald-500/80 bg-slate-900/90 shadow-lg shadow-emerald-500/5' 
                      : 'border-slate-800/80'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/60">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-emerald-400 font-bold">{item.id}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold font-mono ${
                          item.status === 'Funds Held' 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : item.status === 'Inspection Clearance'
                            ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {item.status}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-white mt-1">{item.propertyTitle}</h3>
                      <p className="text-xs text-slate-400">{item.location}</p>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-xs text-slate-500 font-mono">Total Transaction</p>
                      <p className="text-lg font-black text-amber-400">{item.amountInEscrow}</p>
                    </div>
                  </div>

                  {/* ESCROW SUMMARY ROW */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[10px] font-mono uppercase">Buyer</span>
                      <span className="text-slate-200 font-semibold">{item.buyerName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] font-mono uppercase">Title Clearance</span>
                      <span className="text-emerald-400 font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> {item.titleVerification}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] font-mono uppercase">Deposit Secured</span>
                      <span className="text-slate-200 font-mono font-bold">{item.depositPaid}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* SELECTED ESCROW DRAWER */}
            {selectedTransaction && (
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-5 sticky top-20">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                  <div>
                    <span className="text-xs font-mono text-emerald-400 font-bold">{selectedTransaction.id}</span>
                    <h2 className="text-base font-bold text-slate-100">Escrow Milestone Tracker</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTransaction(null)}
                    className="p-1 text-slate-400 hover:text-white bg-slate-800 rounded-lg transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* MILESTONE PROCESS */}
                <div className="space-y-3">
                  <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">1. Deposit Received in Escrow</span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">2. Title Document Verification</span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">3. Physical Inspection Approval</span>
                      <Clock className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">4. Seller Funds Payout</span>
                      <AlertCircle className="w-4 h-4 text-slate-600" />
                    </div>
                  </div>
                </div>

                {/* ACTION BUTTONS */}
                <div className="space-y-2">
                  <button
                    type="button"
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Authorize Milestone Payout</span>
                  </button>
                  <button
                    type="button"
                    className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Download Escrow Receipt</span>
                  </button>
                </div>
              </div>
            )}

          </div>
        )}

        {/* CONTRACTS TAB CONTENT */}
        {activeTab === 'contracts' && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="p-4">Document Title</th>
                    <th className="p-4">Parties Involved</th>
                    <th className="p-4">Doc Type</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {contractsList.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="p-4 font-bold text-white flex items-center gap-2">
                        <FileCode className="w-4 h-4 text-brand-400 shrink-0" />
                        <div>
                          <span>{doc.title}</span>
                          <span className="block text-[10px] font-mono text-slate-500">{doc.fileSize}</span>
                        </div>
                      </td>
                      <td className="p-4 text-slate-300">{doc.parties}</td>
                      <td className="p-4 font-mono text-slate-400">{doc.type}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono ${
                          doc.status === 'Fully Executed' 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {doc.status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors">
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors">
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}