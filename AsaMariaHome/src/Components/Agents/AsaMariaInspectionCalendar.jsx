import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  User, 
  Video, 
  Plus, 
  CheckCircle2, 
  AlertCircle, 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  Phone, 
  ExternalLink,
  Building2,
  Filter
} from 'lucide-react';
// import { AsaMariaHomeAgentSidebar } from './AsaMariaHomeAgentSidebar';

export function AsaMariaInspectionCalendar() {
  const [selectedDate, setSelectedDate] = useState('2026-09-16');
  const [viewMode, setViewMode] = useState('day'); // 'day' | 'week' | 'list'
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [filterType, setFilterType] = useState('All'); // All | Physical | Virtual

  // Sample Scheduled Inspections Data
  const [inspections, setInspections] = useState([
    {
      id: 'INSP-401',
      clientName: 'Dr. Chidi Okafor',
      clientPhone: '+234 803 123 4567',
      propertyTitle: 'Luxury 4-Bedroom Duplex',
      location: 'Chevron Cooperative Estate, Lekki Phase 1, Lagos',
      date: '2026-09-16',
      time: '10:00 AM',
      type: 'Physical', // Physical | Virtual
      status: 'Confirmed', // Confirmed | Pending | Completed | Cancelled
      gatePassCode: 'AM-4920',
      price: '₦350,000,000',
      notes: 'Client requested to view master bedroom & solar setup specifically.'
    },
    {
      id: 'INSP-402',
      clientName: 'Amina Bello',
      clientPhone: '+234 812 987 6543',
      propertyTitle: 'Modern Waterfront Apartment',
      location: 'Victoria Island, Lagos',
      date: '2026-09-16',
      time: '02:30 PM',
      type: 'Virtual',
      meetingUrl: 'https://meet.jit.si/AsaMaria-Inspection-402',
      status: 'Confirmed',
      price: '₦12,000,000/yr',
      notes: 'Live walkthrough via Google Meet/Zoom.'
    },
    {
      id: 'INSP-403',
      clientName: 'Engr. Tunde Bakare',
      clientPhone: '+234 701 444 8899',
      propertyTitle: 'Commercial Office Space',
      location: 'Ikeja GRA, Lagos',
      date: '2026-09-17',
      time: '11:15 AM',
      type: 'Physical',
      status: 'Pending Approval',
      gatePassCode: 'Awaiting',
      price: '₦450,000,000',
      notes: 'Awaiting buyer confirmation for morning slot.'
    },
    {
      id: 'INSP-404',
      clientName: 'Funke Akindele',
      clientPhone: '+234 809 333 2211',
      propertyTitle: '3-Bedroom Terrace Townhouse',
      location: 'Chevron, Lekki, Lagos',
      date: '2026-09-18',
      time: '04:00 PM',
      type: 'Physical',
      status: 'Completed',
      gatePassCode: 'AM-1022',
      price: '₦120,000,000',
      notes: 'Inspection finished. Client submitted offer letter.'
    }
  ]);

  // Form state for scheduling new inspection
  const [newInspection, setNewInspection] = useState({
    clientName: '',
    clientPhone: '',
    propertyTitle: 'Luxury 4-Bedroom Duplex',
    date: '2026-09-16',
    time: '12:00 PM',
    type: 'Physical',
    notes: ''
  });

  const filteredInspections = inspections.filter(insp => {
    if (filterType === 'All') return true;
    return insp.type === filterType;
  });

  const handleCreateInspection = (e) => {
    e.preventDefault();
    const created = {
      id: `INSP-${Math.floor(400 + Math.random() * 100)}`,
      clientName: newInspection.clientName,
      clientPhone: newInspection.clientPhone,
      propertyTitle: newInspection.propertyTitle,
      location: 'Lekki Phase 1, Lagos',
      date: newInspection.date,
      time: newInspection.time,
      type: newInspection.type,
      status: 'Confirmed',
      gatePassCode: newInspection.type === 'Physical' ? `AM-${Math.floor(1000 + Math.random() * 9000)}` : 'N/A',
      price: '₦350,000,000',
      notes: newInspection.notes
    };
    setInspections([...inspections, created]);
    setIsScheduleModalOpen(false);
  };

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
              <CalendarIcon className="w-7 h-7 text-brand-400" />
              <span>Inspection Calendar</span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Schedule, track, and manage physical estate visits and virtual property tours with clients.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsScheduleModalOpen(true)}
            className="py-2.5 px-4 bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white font-semibold rounded-xl text-xs sm:text-sm shadow-lg shadow-brand-500/20 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Inspection</span>
          </button>
        </div>

        {/* CONTROLS & FILTERS */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900/60 p-3 rounded-2xl border border-slate-800/80">
          
          {/* VIEW SWITCHER */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 border border-slate-800 rounded-xl w-full md:w-auto">
            {['day', 'week', 'list'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`flex-1 md:flex-none px-4 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                  viewMode === mode 
                    ? 'bg-brand-500 text-white shadow-md' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {mode} View
              </button>
            ))}
          </div>

          {/* TOUR TYPE FILTER */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            {['All', 'Physical', 'Virtual'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  filterType === type 
                    ? 'bg-slate-800 text-white border border-slate-700' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {type} Tours
              </button>
            ))}
          </div>
        </div>

        {/* INSPECTIONS LIST & CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredInspections.map((insp) => (
            <div 
              key={insp.id}
              className="bg-slate-900/60 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all"
            >
              {/* TOP HEADER */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold font-mono uppercase ${
                      insp.type === 'Physical'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                    }`}>
                      {insp.type} Inspection
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">{insp.id}</span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-1.5 line-clamp-1">{insp.propertyTitle}</h3>
                  <p className="text-xs font-mono text-amber-400 font-bold">{insp.price}</p>
                </div>
              </div>

              {/* TIME & LOCATION BOX */}
              <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2 text-xs">
                <div className="flex items-center gap-2 text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-brand-400 shrink-0" />
                  <span className="font-mono font-bold">{insp.date} • {insp.time}</span>
                </div>

                <div className="flex items-start gap-2 text-slate-400">
                  <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{insp.location}</span>
                </div>
              </div>

              {/* CLIENT DETAILS */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-300 font-bold text-xs border border-slate-700">
                    <User className="w-4 h-4 text-brand-400" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-200">{insp.clientName}</p>
                    <p className="text-[10px] text-slate-400">{insp.clientPhone}</p>
                  </div>
                </div>

                {insp.type === 'Physical' ? (
                  <div className="text-right">
                    <span className="text-[9px] text-slate-500 font-mono uppercase block">Gate Pass</span>
                    <span className="text-xs font-mono font-bold text-emerald-400">{insp.gatePassCode}</span>
                  </div>
                ) : (
                  <a
                    href={insp.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1 px-2.5 bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 border border-sky-500/30 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Join Call</span>
                  </a>
                )}
              </div>

            </div>
          ))}
        </div>

      </main>

      {/* SCHEDULE INSPECTION MODAL */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-6 space-y-5 shadow-2xl">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-brand-400" />
                <span>Schedule Property Inspection</span>
              </h2>
              <button 
                type="button" 
                onClick={() => setIsScheduleModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white bg-slate-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInspection} className="space-y-4">
              
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Client Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Dr. Chidi Okafor"
                  value={newInspection.clientName}
                  onChange={(e) => setNewInspection({ ...newInspection, clientName: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-brand-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Client Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+234 803 000 0000"
                    value={newInspection.clientPhone}
                    onChange={(e) => setNewInspection({ ...newInspection, clientPhone: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-brand-500"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Tour Type</label>
                  <select
                    value={newInspection.type}
                    onChange={(e) => setNewInspection({ ...newInspection, type: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-brand-500"
                  >
                    <option value="Physical">Physical On-Site Visit</option>
                    <option value="Virtual">Virtual Live Video Tour</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Inspection Date</label>
                  <input
                    type="date"
                    value={newInspection.date}
                    onChange={(e) => setNewInspection({ ...newInspection, date: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-brand-500"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Inspection Time</label>
                  <input
                    type="time"
                    value={newInspection.time}
                    onChange={(e) => setNewInspection({ ...newInspection, time: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-brand-500"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 bg-brand-500 hover:bg-brand-400 text-white rounded-xl text-xs font-bold shadow-lg shadow-brand-500/20"
                >
                  Confirm Booking
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}