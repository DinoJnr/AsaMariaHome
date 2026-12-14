import React, { useState } from 'react';
import { 
  User, 
  Edit3, 
  Save, 
  CheckCircle2, 
  BadgeCheck 
} from 'lucide-react';

export function AsaMariaCompanyProfileBio({ user }) {
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState({
    companyName: user?.companyName || user?.name || 'Apex Civil & Structural Engineering Ltd.',
    contactEmail: user?.email || 'contact@apexcivil.com',
    phoneNumber: '+234 803 456 7890',
    website: 'https://www.apexcivil.ng',
    headquarters: '14 Admiralty Way, Lekki Phase 1, Lagos State',
    yearsInOperation: 12,
    teamSize: '45+ Engineers & Technicians',
    bio: 'Apex Civil & Structural Engineering Ltd is a premier construction and consulting firm operating across West Africa. Specializing in high-rise structural design, luxury residential duplexes, and civil infrastructure, we combine COREN-certified engineering rigor with modern project execution standards.',
    specialties: [
      'Structural Steel & Reinforced Concrete Framing',
      'Turnkey Residential Duplex Construction',
      'Geotechnical Piling & Soil Integrity Testing',
      'Commercial Building Retrofitting & Facades'
    ]
  });

  const handleSave = (e) => {
    e.preventDefault();
    setIsEditing(false);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* HEADER BANNER */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <User className="w-4 h-4" />
            <span>AsaMaria Partner Portal • Identity Settings</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Company Profile & Bio</h1>
          <p className="text-xs text-slate-300 mt-1">
            Manage your firm's executive bio, primary contact channels, and operational background visible to consulting clients.
          </p>
        </div>

        <button
          onClick={() => setIsEditing(!isEditing)}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shadow-md flex items-center gap-1.5 self-start sm:self-auto shrink-0"
        >
          {isEditing ? <Save className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
          <span>{isEditing ? 'Save Changes' : 'Edit Profile'}</span>
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* BASIC DETAILS CARD */}
        <div className="bg-slate-900 border border-slate-800 shadow-lg rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold text-base">
              {profile.companyName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                {profile.companyName}
                <BadgeCheck className="w-5 h-5 text-amber-400" />
              </h2>
              <p className="text-xs font-mono text-slate-300">Verified AsaMaria Partner Firm</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-mono text-slate-300 mb-1">Company Registered Name</label>
              <input
                type="text"
                disabled={!isEditing}
                value={profile.companyName}
                onChange={(e) => setProfile({ ...profile, companyName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white disabled:text-slate-300 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block font-mono text-slate-300 mb-1">Official Contact Email</label>
              <input
                type="email"
                disabled={!isEditing}
                value={profile.contactEmail}
                onChange={(e) => setProfile({ ...profile, contactEmail: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white disabled:text-slate-300 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block font-mono text-slate-300 mb-1">Corporate Phone Number</label>
              <input
                type="text"
                disabled={!isEditing}
                value={profile.phoneNumber}
                onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white disabled:text-slate-300 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block font-mono text-slate-300 mb-1">Website URL</label>
              <input
                type="text"
                disabled={!isEditing}
                value={profile.website}
                onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white disabled:text-slate-300 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-slate-300 text-xs mb-1">Headquarters & Site Office Address</label>
            <input
              type="text"
              disabled={!isEditing}
              value={profile.headquarters}
              onChange={(e) => setProfile({ ...profile, headquarters: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white disabled:text-slate-300 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* EXECUTIVE BIO & SPECIALTIES CARD */}
        <div className="bg-slate-900 border border-slate-800 shadow-lg rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
            Executive Bio & Engineering Focus
          </h3>

          <div>
            <label className="block font-mono text-slate-300 text-xs mb-1">Company Executive Overview</label>
            <textarea
              rows={4}
              disabled={!isEditing}
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-200 disabled:text-slate-300 focus:outline-none focus:border-amber-500 leading-relaxed font-sans"
            />
          </div>

          <div>
            <label className="block font-mono text-slate-300 text-xs mb-2">Core Technical Specialties</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {profile.specialties.map((spec, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-amber-400 font-mono flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{spec}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}