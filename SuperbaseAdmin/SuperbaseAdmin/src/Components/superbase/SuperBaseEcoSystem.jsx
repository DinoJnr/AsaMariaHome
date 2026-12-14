import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  MapPin,
  Phone,
  Mail,
  UserCheck,
  BadgeCheck,
  Bed,
  Bath,
  Maximize,
  X,
  ShieldCheck,
  Building,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Camera,
  ArrowLeft,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { getSuperbaseEcosystemApi } from '../../api/superbaseApi/superBaseHub.api';

const FALLBACK_AVATAR =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250';
const FALLBACK_PROPERTY_IMG =
  'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&q=80&w=1200';

const mapCategoryLabel = (prop) => {
  if (prop.category === 'land') return 'Buy Land & Plots';
  if (prop.category === 'shortlet' || prop.listingType === 'Shortlet') return 'Short-Lets';
  if (prop.category === 'commercial') return 'Office Spaces';
  if (prop.listingType === 'Rent') return 'House Rentals';
  return 'Buy Houses';
};

const formatNairaPrice = (prop) => {
  const formatted = `₦${Number(prop.price || 0).toLocaleString()}`;
  if (prop.listingType === 'Shortlet' || prop.category === 'shortlet') return `${formatted} / night`;
  if (prop.listingType === 'Rent') return `${formatted} / yr`;
  return formatted;
};

const formatWhatsappNumber = (phone = '') => {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) return `234${digits.slice(1)}`;
  return digits;
};

export default function SuperBaseEcoSystem() {
  const [agents, setAgents] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedAgentFilter, setSelectedAgentFilter] = useState('ALL');

  const [activeAgentModal, setActiveAgentModal] = useState(null);
  const [activePropertyModal, setActivePropertyModal] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const loadEcosystem = async () => {
    try {
      setLoading(true);
      setPageError('');
      const res = await getSuperbaseEcosystemApi();

      const rawAgents = res.data?.agents || [];
      const mappedAgents = rawAgents.map((ag) => ({
        id: ag._id,
        name: ag.name,
        agency: ag.agencyName || ag.name,
        role: ag.role === 'AGENCY_ADMIN' ? 'Agency Principal Broker' : 'Registered Real Estate Broker',
        phone: ag.phone || '',
        email: ag.email || '',
        whatsapp: formatWhatsappNumber(ag.phone || ''),
        avatar: ag.avatar || FALLBACK_AVATAR,
        verified: Boolean(ag.agentLicenseNo),
        licenseId: ag.agentLicenseNo || 'PENDING-ID',
        totalListings: ag.totalListings || 0,
        location: ag.officeAddress || 'Nigeria',
        bio:
          ag.bio ||
          'Verified AsaMaria ecosystem real estate partner managing escrow-protected property listings.',
      }));

      const rawProps = res.data?.properties || [];
      const mappedProps = rawProps.map((prop) => {
        const popAgent = prop.agent && typeof prop.agent === 'object' ? prop.agent : null;
        const agentId = popAgent?._id || prop.agent;
        return {
          id: prop._id,
          title: prop.title,
          category: mapCategoryLabel(prop),
          price: formatNairaPrice(prop),
          priceRaw: prop.price || 0,
          location: prop.location,
          state: prop.state,
          city: prop.city,
          bedrooms: prop.category === 'land' ? null : prop.bedrooms,
          bathrooms: prop.category === 'land' ? null : prop.bathrooms,
          furnishing: prop.furnishing || 'semi-furnished',
          plotSize: prop.plotSize || (prop.spaceSqFt ? `${prop.spaceSqFt} sq ft` : ''),
          titleDocument: prop.titleDocument || 'C of O',
          features: prop.features || [],
          images: prop.images?.length ? prop.images : [FALLBACK_PROPERTY_IMG],
          status: prop.status || 'Active',
          escrowProtected: true,
          agentId,
          listedDate: prop.createdAt ? new Date(prop.createdAt).toLocaleDateString() : 'Recently',
          description: prop.description || 'Verified escrow-protected listing on AsaMaria.',
        };
      });

      setAgents(mappedAgents);
      setProperties(mappedProps);
    } catch (err) {
      setPageError(err?.response?.data?.message || 'Could not load ecosystem properties and agents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEcosystem();
  }, []);

  const categories = [
    'ALL',
    'Buy Houses',
    'Buy Land & Plots',
    'House Rentals',
    'Short-Lets',
    'Office Spaces',
  ];

  const getAgent = (agentId) =>
    agents.find((a) => a.id === agentId) || {
      id: agentId || 'UNKNOWN',
      name: 'Registered Agent',
      agency: 'AsaMaria Partner Agency',
      role: 'Real Estate Broker',
      phone: '',
      email: '',
      whatsapp: '',
      avatar: FALLBACK_AVATAR,
      verified: false,
      licenseId: 'N/A',
      totalListings: 0,
      location: 'Nigeria',
      bio: '',
    };

  const filteredProperties = useMemo(() => {
    return properties.filter((item) => {
      const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
      const matchesAgentFilter = selectedAgentFilter === 'ALL' || item.agentId === selectedAgentFilter;

      const linkedAgent = agents.find((a) => a.id === item.agentId);
      const searchLower = searchQuery.toLowerCase();

      const matchesSearch =
        !searchLower ||
        (item.title || '').toLowerCase().includes(searchLower) ||
        (item.location || '').toLowerCase().includes(searchLower) ||
        (item.category || '').toLowerCase().includes(searchLower) ||
        (linkedAgent && linkedAgent.name.toLowerCase().includes(searchLower)) ||
        (linkedAgent && linkedAgent.agency.toLowerCase().includes(searchLower)) ||
        (linkedAgent && linkedAgent.email.toLowerCase().includes(searchLower)) ||
        (linkedAgent && linkedAgent.licenseId.toLowerCase().includes(searchLower));

      return matchesCategory && matchesAgentFilter && matchesSearch;
    });
  }, [properties, agents, searchQuery, selectedCategory, selectedAgentFilter]);

  const handleOpenPropertyModal = (prop) => {
    setActivePropertyModal(prop);
    setActiveImageIndex(0);
  };

  const handleNextImage = () => {
    if (!activePropertyModal) return;
    setActiveImageIndex((prev) => (prev + 1) % activePropertyModal.images.length);
  };

  const handlePrevImage = () => {
    if (!activePropertyModal) return;
    setActiveImageIndex(
      (prev) => (prev - 1 + activePropertyModal.images.length) % activePropertyModal.images.length
    );
  };

  if (loading) {
    return (
      <div className="py-24 flex justify-center items-center">
        <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 font-sans text-slate-100 selection:bg-amber-500 selection:text-slate-950 pb-20 antialiased max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-4">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-slate-900/90 via-slate-950 to-slate-900/80 border border-slate-800/80 p-6 sm:p-8 backdrop-blur-2xl shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[11px] font-mono font-bold tracking-wider uppercase inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> VERIFIED AGENT & PROPERTY ECOSYSTEM
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white">
              Listings & Broker Directory
            </h1>
            <p className="text-xs font-mono text-slate-400 max-w-xl">
              Live database feed of all listed properties and their registered listing brokers. Click any property card or agent profile to inspect full details.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 flex items-center gap-4 shadow-xl">
              <div className="flex -space-x-3 overflow-hidden">
                {agents.slice(0, 5).map((ag) => (
                  <img
                    key={ag.id}
                    src={ag.avatar}
                    alt={ag.name}
                    className="inline-block h-10 w-10 rounded-full ring-2 ring-slate-900 object-cover"
                  />
                ))}
              </div>
              <div className="font-mono text-xs">
                <p className="text-white font-bold">{agents.length} Registered Brokers</p>
                <p className="text-amber-400 text-[10px] font-bold">
                  {properties.length} Active Listings
                </p>
              </div>
            </div>

            <button
              onClick={loadEcosystem}
              className="p-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-all"
              title="Refresh Ecosystem"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {pageError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
          <span>{pageError}</span>
          <button onClick={loadEcosystem} className="underline font-bold">
            Retry
          </button>
        </div>
      )}

      <div className="p-4 sm:p-6 bg-slate-900/90 border border-slate-800/80 rounded-[2rem] shadow-2xl space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, location, email, broker name, agency, or license..."
              className="w-full bg-slate-950/80 border border-slate-800 focus:border-amber-500/60 rounded-2xl pl-11 pr-10 py-3 text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-3 relative font-mono text-xs">
            <select
              value={selectedAgentFilter}
              onChange={(e) => setSelectedAgentFilter(e.target.value)}
              className="w-full appearance-none bg-slate-950/80 border border-slate-800 focus:border-amber-500/60 rounded-2xl px-4 py-3 text-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Brokers & Agencies</option>
              {agents.map((ag) => (
                <option key={ag.id} value={ag.id}>
                  {ag.name} ({ag.agency})
                </option>
              ))}
            </select>
            <UserCheck className="w-4 h-4 text-slate-500 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="md:col-span-3 flex items-center justify-end px-4 py-2 bg-slate-950/50 border border-slate-800/60 rounded-2xl font-mono text-xs text-slate-400">
            <span>
              Listings Found: <strong className="text-amber-400 font-bold">{filteredProperties.length}</strong>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none border-t border-slate-800/60 pt-4 font-mono text-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl transition-all font-bold text-[11px] whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
                  : 'bg-slate-950/60 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProperties.length > 0 ? (
          filteredProperties.map((prop) => {
            const agent = getAgent(prop.agentId);
            return (
              <div
                key={prop.id}
                className="group bg-slate-900/90 border border-slate-800/80 hover:border-amber-500/40 rounded-[2.2rem] overflow-hidden transition-all shadow-2xl flex flex-col justify-between cursor-pointer"
                onClick={() => handleOpenPropertyModal(prop)}
              >
                <div>
                  <div className="relative w-full aspect-[16/10] overflow-hidden bg-slate-950">
                    <img
                      src={prop.images[0]}
                      alt={prop.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />

                    <div className="absolute top-4 left-4 flex gap-2">
                      <span className="px-3 py-1 rounded-full bg-slate-950/80 border border-slate-700 text-amber-400 font-mono text-[10px] font-bold uppercase backdrop-blur-md">
                        {prop.category}
                      </span>
                      {prop.escrowProtected && (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-500/90 text-white font-mono text-[10px] font-bold uppercase backdrop-blur-md flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" /> {prop.status}
                        </span>
                      )}
                    </div>

                    {prop.images.length > 1 && (
                      <div className="absolute top-4 right-4 bg-slate-950/80 border border-slate-700 px-2.5 py-1 rounded-full text-white font-mono text-[10px] font-bold flex items-center gap-1 backdrop-blur-md">
                        <Camera className="w-3 h-3 text-amber-400" /> {prop.images.length} Photos
                      </div>
                    )}

                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                      <span className="font-mono font-black text-white text-xl sm:text-2xl drop-shadow-md">
                        {prop.price}
                      </span>
                      <span className="text-[10px] font-mono text-slate-300 bg-slate-950/80 px-2.5 py-1 rounded-lg border border-slate-800 backdrop-blur-md">
                        {prop.listedDate}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <h3 className="font-bold text-white text-base hover:text-amber-400 line-clamp-2 leading-snug">
                      {prop.title}
                    </h3>
                    <p className="text-slate-400 text-xs flex items-center gap-1.5 font-mono truncate">
                      <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">{prop.location}</span>
                    </p>

                    <div className="flex items-center gap-4 pt-2 border-t border-slate-800/60 font-mono text-xs text-slate-400">
                      {prop.bedrooms != null && (
                        <span className="flex items-center gap-1">
                          <Bed className="w-3.5 h-3.5 text-amber-400" /> {prop.bedrooms} Beds
                        </span>
                      )}
                      {prop.bathrooms != null && (
                        <span className="flex items-center gap-1">
                          <Bath className="w-3.5 h-3.5 text-amber-400" /> {prop.bathrooms} Baths
                        </span>
                      )}
                      {prop.plotSize && (
                        <span className="flex items-center gap-1">
                          <Maximize className="w-3.5 h-3.5 text-amber-400" /> {prop.plotSize}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveAgentModal(agent);
                  }}
                  className="p-3.5 mx-4 mb-4 bg-slate-950/80 border border-slate-800/80 hover:border-amber-500/50 rounded-2xl flex items-center justify-between gap-3 font-mono transition-all group/agent"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={agent.avatar}
                      alt={agent.name}
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-slate-800 group-hover/agent:ring-amber-500"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white group-hover/agent:text-amber-400 truncate flex items-center gap-1">
                        {agent.name}
                        {agent.verified && <BadgeCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">{agent.agency}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {agent.email && (
                      <a
                        href={`mailto:${agent.email}`}
                        onClick={(e) => e.stopPropagation()}
                        title={`Email: ${agent.email}`}
                        className="p-2 rounded-xl bg-slate-900 text-amber-400 hover:bg-amber-500 hover:text-slate-950 transition-all border border-slate-800"
                      >
                        <Mail className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {agent.whatsapp && (
                      <a
                        href={`https://wa.me/${agent.whatsapp}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title="Chat on WhatsApp"
                        className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950 transition-all border border-emerald-500/20"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full py-16 text-center bg-slate-900/50 border border-slate-800 rounded-[2.5rem] font-mono">
            <Building className="w-10 h-10 text-slate-600 mx-auto mb-2" />
            <p className="text-slate-300 font-bold">No inventory listings match your search criteria</p>
          </div>
        )}
      </div>

      {/* MODAL 1: PROPERTY DETAIL */}
      {activePropertyModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setActivePropertyModal(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-[2.5rem] max-w-4xl w-full p-5 sm:p-8 space-y-6 font-mono relative shadow-2xl my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md py-3 -mt-2 -mx-2 px-2 flex items-center justify-between border-b border-slate-800/80 mb-4">
              <button
                onClick={() => setActivePropertyModal(null)}
                className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-2 transition-all shadow-lg cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 stroke-[3]" /> Back to All Listings
              </button>

              <button
                onClick={() => setActivePropertyModal(null)}
                className="p-2.5 rounded-2xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-300 border border-slate-700 transition-all flex items-center justify-center cursor-pointer"
                title="Exit Modal"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="relative w-full aspect-[16/9] rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 group/gallery">
                <img
                  src={activePropertyModal.images[activeImageIndex]}
                  alt={activePropertyModal.title}
                  className="w-full h-full object-cover transition-all duration-300"
                />

                <div className="absolute top-4 left-4 z-10">
                  <span className="px-3 py-1 rounded-full bg-slate-950/80 border border-slate-700 text-amber-400 text-xs font-bold uppercase backdrop-blur-md">
                    {activePropertyModal.category}
                  </span>
                </div>

                {activePropertyModal.images.length > 1 && (
                  <>
                    <button
                      onClick={handlePrevImage}
                      className="absolute left-3 top-1/2 -translate-y-1/2 p-3 rounded-full bg-slate-950/80 text-white hover:bg-amber-500 hover:text-slate-950 border border-slate-700 transition-all z-10"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={handleNextImage}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-3 rounded-full bg-slate-950/80 text-white hover:bg-amber-500 hover:text-slate-950 border border-slate-700 transition-all z-10"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>

                    <div className="absolute bottom-4 right-4 bg-slate-950/80 border border-slate-700 px-3 py-1 rounded-full text-amber-400 text-xs font-bold backdrop-blur-md">
                      {activeImageIndex + 1} / {activePropertyModal.images.length}
                    </div>
                  </>
                )}
              </div>

              {activePropertyModal.images.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                  {activePropertyModal.images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`relative aspect-[16/10] h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                        activeImageIndex === idx
                          ? 'border-amber-500 ring-2 ring-amber-500/30'
                          : 'border-slate-800 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between gap-2 border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-white font-sans">
                    {activePropertyModal.title}
                  </h2>
                  <p className="text-slate-400 text-xs flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-amber-400" /> {activePropertyModal.location}
                  </p>
                </div>
                <div className="text-2xl sm:text-3xl font-black text-amber-400">
                  {activePropertyModal.price}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800/80 text-xs">
                {activePropertyModal.bedrooms != null && (
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Bedrooms</span>
                    <span className="font-bold text-white flex items-center gap-1">
                      <Bed className="w-3.5 h-3.5 text-amber-400" /> {activePropertyModal.bedrooms}
                    </span>
                  </div>
                )}
                {activePropertyModal.bathrooms != null && (
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Bathrooms</span>
                    <span className="font-bold text-white flex items-center gap-1">
                      <Bath className="w-3.5 h-3.5 text-amber-400" /> {activePropertyModal.bathrooms}
                    </span>
                  </div>
                )}
                {activePropertyModal.plotSize && (
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Plot / Space</span>
                    <span className="font-bold text-white">{activePropertyModal.plotSize}</span>
                  </div>
                )}
                {activePropertyModal.titleDocument && (
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Title / Legal Deed</span>
                    <span className="font-bold text-amber-400">{activePropertyModal.titleDocument}</span>
                  </div>
                )}
              </div>

              {activePropertyModal.features && activePropertyModal.features.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400 uppercase">Features & Amenities:</span>
                  <div className="flex flex-wrap gap-2">
                    {activePropertyModal.features.map((feat, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-xs flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> {feat}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase">Description:</span>
                <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
                  {activePropertyModal.description}
                </p>
              </div>

              {(() => {
                const modalAgent = getAgent(activePropertyModal.agentId);
                return (
                  <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={modalAgent.avatar}
                        alt={modalAgent.name}
                        className="w-12 h-12 rounded-full object-cover ring-2 ring-amber-500"
                      />
                      <div>
                        <p className="text-xs font-bold text-white">{modalAgent.name}</p>
                        <p className="text-[11px] text-amber-400">{modalAgent.agency}</p>
                        <p className="text-[10px] text-slate-500">{modalAgent.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {modalAgent.email && (
                        <a
                          href={`mailto:${modalAgent.email}`}
                          className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5"
                        >
                          <Mail className="w-4 h-4 text-amber-400" /> Email Agent
                        </a>
                      )}
                      {modalAgent.whatsapp && (
                        <a
                          href={`https://wa.me/${modalAgent.whatsapp}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5"
                        >
                          <MessageSquare className="w-4 h-4" /> WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: AGENT BROKER PROFILE DOSSIER */}
      {activeAgentModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setActiveAgentModal(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-[2.5rem] max-w-2xl w-full p-6 sm:p-8 space-y-6 font-mono relative shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActiveAgentModal(null)}
              className="absolute top-6 right-6 p-2.5 rounded-2xl bg-slate-800 text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
              title="Close Modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col sm:flex-row items-center gap-5 border-b border-slate-800 pb-6 pt-2 sm:pt-0">
              <img
                src={activeAgentModal.avatar}
                alt={activeAgentModal.name}
                className="w-24 h-24 rounded-full object-cover ring-4 ring-amber-500/30"
              />
              <div className="space-y-1 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <h2 className="text-2xl font-black text-white font-sans">{activeAgentModal.name}</h2>
                  {activeAgentModal.verified && <BadgeCheck className="w-5 h-5 text-amber-400" />}
                </div>
                <p className="text-amber-400 font-bold text-xs">
                  {activeAgentModal.role} • {activeAgentModal.agency}
                </p>
                <p className="text-slate-400 text-[11px] flex items-center justify-center sm:justify-start gap-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" /> {activeAgentModal.location}
                </p>
                <p className="text-slate-500 text-[11px]">
                  License ID:{' '}
                  <span className="text-slate-300 font-bold">{activeAgentModal.licenseId}</span> •{' '}
                  {activeAgentModal.totalListings} Listed Properties
                </p>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3 text-xs">
              <p className="text-amber-400 font-bold uppercase text-[10px] tracking-wider">
                Direct Verified Credentials
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={`mailto:${activeAgentModal.email}`}
                  className="flex items-center gap-2 text-slate-300 hover:text-amber-400 transition-colors"
                >
                  <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="truncate">{activeAgentModal.email}</span>
                </a>

                <a
                  href={`tel:${activeAgentModal.phone}`}
                  className="flex items-center gap-2 text-slate-300 hover:text-amber-400 transition-colors"
                >
                  <Phone className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{activeAgentModal.phone}</span>
                </a>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/50 p-4 rounded-2xl border border-slate-800/80">
              {activeAgentModal.bio}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeAgentModal.phone && (
                <a
                  href={`tel:${activeAgentModal.phone}`}
                  className="px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition-all"
                >
                  <Phone className="w-4 h-4" /> Call Broker
                </a>
              )}
              {activeAgentModal.whatsapp && (
                <a
                  href={`https://wa.me/${activeAgentModal.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-2 transition-all"
                >
                  <MessageSquare className="w-4 h-4" /> Open WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}