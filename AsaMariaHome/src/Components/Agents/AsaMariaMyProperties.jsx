import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, 
  PlusCircle, 
  Search, 
  Eye, 
  Users, 
  ExternalLink, 
  Edit3, 
  MapPin, 
  Bed, 
  Bath,
  EyeOff,
  Trash2,
  Loader2,
  Percent,
  PercentCircle,
  X
} from 'lucide-react';
import { 
  getAgentPropertiesApi, 
  updatePropertyApi, 
  deletePropertyApi 
} from '../../api/agent/agentProperties.api';

export function AsaMariaMyProperties() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Negotiation Modal State
  const [negotiateModalProp, setNegotiateModalProp] = useState(null);
  const [customFeePercentage, setCustomFeePercentage] = useState(9);
  const [updatingFee, setUpdatingFee] = useState(false);

  useEffect(() => {
    fetchProperties();
  }, []);

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const response = await getAgentPropertiesApi();
      setProperties(response.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch properties.');
    } finally {
      setLoading(false);
    }
  };

  const toggleListingStatus = async (id, currentStatus) => {
    const isListed = currentStatus === 'Active';
    const newStatus = isListed ? 'Unlisted' : 'Active';

    try {
      await updatePropertyApi(id, { status: newStatus, isListed: !isListed });
      setProperties((prev) =>
        prev.map((prop) =>
          prop._id === id ? { ...prop, status: newStatus, isListed: !isListed } : prop
        )
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this property listing?')) return;

    try {
      await deletePropertyApi(id);
      setProperties((prev) => prev.filter((prop) => prop._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete property');
    }
  };

  // Save new negotiated commission percentage
  const handleSaveNegotiatedFee = async (e) => {
    e.preventDefault();
    if (!negotiateModalProp) return;

    const feeNum = parseFloat(customFeePercentage);
    if (feeNum > 9) {
      alert("Percentage cannot exceed the standard 9% maximum limit.");
      return;
    }

    setUpdatingFee(true);
    try {
      await updatePropertyApi(negotiateModalProp._id, { agencyFeePercentage: feeNum });

      setProperties((prev) =>
        prev.map((prop) =>
          prop._id === negotiateModalProp._id
            ? { ...prop, agencyFeePercentage: feeNum }
            : prop
        )
      );

      setNegotiateModalProp(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update commission percentage.');
    } finally {
      setUpdatingFee(false);
    }
  };

  const filteredProperties = properties.filter((prop) => {
    const matchesSearch =
      prop.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prop.location?.toLowerCase().includes(searchTerm.toLowerCase());
    if (selectedFilter === 'All') return matchesSearch;
    return matchesSearch && prop.status === selectedFilter;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <div className="flex items-center gap-3 text-slate-400 text-sm">
          <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
          <span>Loading your property portfolio...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row font-sans">
      <main className="flex-1 p-4 lg:p-8 pt-20 lg:pt-8 max-w-7xl mx-auto w-full space-y-6">
        
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <Building2 className="w-7 h-7 text-amber-400" />
              <span>My Property Portfolio</span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Manage listings, adjust negotiated rates (up to 9%), or review platform splits.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/agent/properties/new')}
            className="py-2.5 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold rounded-xl text-xs sm:text-sm shadow-lg shadow-amber-500/10 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add New Property</span>
          </button>
        </div>

        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-400 text-xs">
            {error}
          </div>
        )}

        {/* SEARCH & FILTERS */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900/60 p-3 rounded-2xl border border-slate-800/80">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search by title or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto scrollbar-none pb-1 md:pb-0">
            {['All', 'Active', 'Under Escrow', 'Unlisted', 'Draft', 'Sold / Rented'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setSelectedFilter(tab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                  selectedFilter === tab
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* GRID LISTING */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProperties.length > 0 ? (
            filteredProperties.map((prop) => {
              const priceNum = Number(prop.price) || 0;
              const feePct = prop.agencyFeePercentage ?? 9;
              
              const totalFee = (priceNum * feePct) / 100;
              const platformCharge = totalFee * 0.05; // 5% of total fee
              const agentNetEarnings = totalFee * 0.95; // 95% of total fee

              return (
                <div 
                  key={prop._id}
                  className="bg-slate-900/50 border border-slate-800/80 hover:border-slate-700/80 rounded-2xl overflow-hidden flex flex-col justify-between transition-all group"
                >
                  <div className="relative h-48 w-full overflow-hidden bg-slate-900">
                    <img 
                      src={prop.images?.[0] || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=600&q=80'} 
                      alt={prop.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider font-mono shadow-md ${
                        prop.status === 'Active'
                          ? 'bg-emerald-500 text-slate-950'
                          : prop.status === 'Unlisted'
                          ? 'bg-rose-500 text-white'
                          : 'bg-amber-400 text-slate-950'
                      }`}>
                        {prop.status || 'Active'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setNegotiateModalProp(prop);
                        setCustomFeePercentage(feePct);
                      }}
                      className="absolute top-3 right-3 bg-slate-950/80 hover:bg-slate-900 border border-slate-800 text-amber-400 p-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1 shadow-lg backdrop-blur-sm transition-all"
                      title="Modify Agreed Percentage (Max 9%)"
                    >
                      <Percent className="w-3.5 h-3.5" />
                      <span>{feePct}% Agreed</span>
                    </button>
                  </div>

                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-100 group-hover:text-amber-400 transition-colors line-clamp-1">
                        {prop.title}
                      </h3>
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-1 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>{prop.location}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-400 py-2 border-y border-slate-800/60 font-mono">
                      {prop.bedrooms > 0 && (
                        <span className="flex items-center gap-1">
                          <Bed className="w-3.5 h-3.5 text-slate-500" />
                          <span>{prop.bedrooms} Beds</span>
                        </span>
                      )}
                      {prop.bathrooms > 0 && (
                        <span className="flex items-center gap-1">
                          <Bath className="w-3.5 h-3.5 text-slate-500" />
                          <span>{prop.bathrooms} Baths</span>
                        </span>
                      )}
                    </div>

                    {/* PRICE AND COMMISSION SPLIT BREAKDOWN */}
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10px] text-slate-500 uppercase font-mono tracking-wider">Property Price</p>
                          <p className="text-base font-extrabold text-amber-400">₦{priceNum.toLocaleString()}</p>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
                          <span className="flex items-center gap-1" title="Views">
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                            <span>{prop.views || 0}</span>
                          </span>
                          <span className="flex items-center gap-1" title="Inquiries / Leads">
                            <Users className="w-3.5 h-3.5 text-amber-400" />
                            <span>{prop.leads || 0}</span>
                          </span>
                        </div>
                      </div>

                      {/* FEE SPLIT DISPLAY BOX */}
                      <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1 font-mono text-[11px]">
                        <div className="flex justify-between text-slate-400">
                          <span>Agency Fee ({feePct}%):</span>
                          <span className="font-bold text-slate-200">₦{totalFee.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-amber-400 text-[10px]">
                          <span>Platform Fee (5% of fee):</span>
                          <span>₦{platformCharge.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-emerald-400 pt-1 border-t border-slate-900 font-bold">
                          <span>Agent Net Pay:</span>
                          <span>₦{agentNetEarnings.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* FOOTER ACTIONS */}
                  <div className="p-3 bg-slate-900/90 border-t border-slate-800/80 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/agent/properties/edit/${prop._id}`)}
                      className="flex-1 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                      <span>Manage</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleListingStatus(prop._id, prop.status)}
                      className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                        prop.status === 'Active'
                          ? 'bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                      }`}
                    >
                      {prop.status === 'Active' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{prop.status === 'Active' ? 'Unlist' : 'Relist'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(prop._id)}
                      title="Delete Property"
                      className="p-1.5 text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-500 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      title="View Live Listing on User Panel"
                      onClick={() => navigate(`/listings/${prop.category || 'properties'}/${prop._id}`)}
                      className="p-1.5 text-slate-400 hover:text-white bg-slate-800/60 hover:bg-slate-700/60 rounded-lg transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  </div>

                </div>
              );
            })
          ) : (
            <div className="col-span-full py-16 text-center bg-slate-900/30 border border-slate-800/60 rounded-2xl space-y-3">
              <Building2 className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm text-slate-400 font-medium">No properties found.</p>
            </div>
          )}
        </div>

      </main>

      {/* ADJUST COMMISSION NEGOTIATION MODAL */}
      {negotiateModalProp && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-6 space-y-5 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                  <PercentCircle className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-100">Negotiate Agency Percentage</h2>
                  <p className="text-[11px] text-slate-400 truncate max-w-[220px]">{negotiateModalProp.title}</p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setNegotiateModalProp(null)}
                className="p-1 text-slate-400 hover:text-white bg-slate-800/80 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNegotiatedFee} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-300">Agreed Percentage (Max 9%)</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="9"
                    value={customFeePercentage}
                    onChange={(e) => setCustomFeePercentage(e.target.value)}
                    className="w-full pl-4 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 font-mono focus:outline-none focus:border-amber-500 transition-colors"
                    required
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-500 text-xs">%</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Initial standard rate is capped at 9%. You can lower this value (e.g. 5%, 6%, 7%) based on negotiation.
                </p>
              </div>

              {/* AUTOMATED SPLIT PREVIEW */}
              {(() => {
                const val = Math.min(parseFloat(customFeePercentage) || 0, 9);
                const price = Number(negotiateModalProp.price) || 0;
                const total = (price * val) / 100;
                const platform = total * 0.05;
                const agent = total * 0.95;

                return (
                  <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl space-y-2 font-mono text-xs">
                    <div className="text-[10px] uppercase text-slate-500 font-bold tracking-wider">Split Calculation Preview</div>
                    <div className="flex justify-between text-slate-300">
                      <span>Agreed Total Fee ({val}%):</span>
                      <span className="font-bold text-slate-100">₦{total.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-amber-400">
                      <span>Platform Charge (5% of fee):</span>
                      <span className="font-bold">₦{platform.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-emerald-400 pt-1 border-t border-slate-900">
                      <span>Agent Net Pay (95% of fee):</span>
                      <span className="font-bold">₦{agent.toLocaleString()}</span>
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setNegotiateModalProp(null)}
                  className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingFee}
                  className="py-2 px-5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold shadow-lg shadow-amber-500/20 transition-all flex items-center gap-2"
                >
                  {updatingFee && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Agreement</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}