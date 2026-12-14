import React, { useState } from 'react';
import { 
  FileCheck, 
  ShieldCheck, 
  BadgeCheck, 
  CheckCircle2, 
  Upload, 
  FileText, 
  AlertCircle, 
  Lock, 
  ExternalLink 
} from 'lucide-react';

export function AsaMariaPracticingLicensesCAC({ user }) {
  const [licenses, setLicenses] = useState({
    corenRegNumber: user?.licenseNumber || 'COREN/REG/2021/89402',
    corenStatus: 'VERIFIED_ACTIVE',
    corenExpiryDate: '2027-12-31',
    cacNumber: 'RC-1492048',
    cacRegistrationDate: '2012-04-18',
    tinNumber: '22019482-0001',
    tinStatus: 'VERIFIED_ACTIVE',
    documents: [
      { id: 'DOC-1', title: 'COREN Practicing License Certificate 2026.pdf', size: '2.4 MB', status: 'VERIFIED', uploadDate: '2026-01-10' },
      { id: 'DOC-2', title: 'CAC Certificate of Incorporation (Form CAC 1.1).pdf', size: '4.1 MB', status: 'VERIFIED', uploadDate: '2026-01-10' },
      { id: 'DOC-3', title: 'FIRS Tax Clearance Certificate (TCC).pdf', size: '1.8 MB', status: 'VERIFIED', uploadDate: '2026-02-14' }
    ]
  });

  return (
    <div className="space-y-6 text-slate-100 font-sans">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <FileCheck className="w-4 h-4" />
            <span>AsaMaria Accreditation Portal</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Practicing Licenses & CAC Verification</h1>
          <p className="text-xs text-slate-400 mt-1">
            Audit your Council for the Regulation of Engineering in Nigeria (COREN) license and CAC corporate registration credentials.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2 rounded-2xl text-xs text-emerald-400 font-mono font-bold">
          <ShieldCheck className="w-4 h-4" />
          <span>Statutory Accreditation Fully Verified</span>
        </div>
      </div>

      {/* STATUTORY NUMBERS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {/* COREN LICENSE */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 font-mono uppercase text-[10px]">COREN Engineering Reg</span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono text-[10px] font-bold">
              Active License
            </span>
          </div>
          <p className="text-lg font-bold font-mono text-amber-400">{licenses.corenRegNumber}</p>
          <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
            <p>Expiry: <strong className="text-white">{licenses.corenExpiryDate}</strong></p>
            <p className="text-[10px] text-slate-500">Council for the Regulation of Engineering in Nigeria</p>
          </div>
        </div>

        {/* CAC REGISTRATION */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 font-mono uppercase text-[10px]">Corporate Affairs Reg</span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono text-[10px] font-bold">
              Verified Entity
            </span>
          </div>
          <p className="text-lg font-bold font-mono text-white">{licenses.cacNumber}</p>
          <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
            <p>Incorporated: <strong className="text-white">{licenses.cacRegistrationDate}</strong></p>
            <p className="text-[10px] text-slate-500">Federal Republic of Nigeria CAC Portal</p>
          </div>
        </div>

        {/* TAX IDENTIFICATION */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 font-mono uppercase text-[10px]">Tax ID Number (TIN)</span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono text-[10px] font-bold">
              FIRS Compliant
            </span>
          </div>
          <p className="text-lg font-bold font-mono text-white">{licenses.tinNumber}</p>
          <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
            <p>Status: <strong className="text-emerald-400">Clearance Current</strong></p>
            <p className="text-[10px] text-slate-500">Federal Inland Revenue Service</p>
          </div>
        </div>
      </div>

      {/* VERIFIED DOCUMENTS LIST */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
            Uploaded Accreditation Certificates & Legal Deeds
          </h2>
          <button className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-bold transition-all flex items-center gap-1.5 border border-slate-700">
            <Upload className="w-3.5 h-3.5" /> Upload Renewal Document
          </button>
        </div>

        <div className="space-y-3">
          {licenses.documents.map((doc) => (
            <div key={doc.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <p className="font-bold text-white font-mono">{doc.title}</p>
                  <span className="text-[10px] text-slate-500 font-mono">Size: {doc.size} • Uploaded on {doc.uploadDate}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-auto">
                <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold flex items-center gap-1">
                  <BadgeCheck className="w-3 h-3" /> Verified
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}