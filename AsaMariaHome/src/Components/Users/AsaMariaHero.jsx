import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Home, Banknote, Sparkles } from 'lucide-react';
import { SiteImage } from '../PropertyTypeViewDetails/SiteImage';
import { SITE_IMAGES } from '../PropertyTypeViewDetails/siteImages';

export function AsaMariaHero() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('buy'); // 'buy', 'rent', 'short-let'
  const [state, setState] = useState('Lagos');
  const [city, setCity] = useState('Lekki');
  const [selectedCategory, setSelectedCategory] = useState('residential');
  const [budget, setBudget] = useState('');

  const categories = [
    { label: 'Residential', value: 'residential', path: 'residential', defaultIntent: 'buy' },
    { label: 'Commercial', value: 'commercial', path: 'commercial', defaultIntent: 'rent' },
    { label: 'Land', value: 'land', path: 'land', defaultIntent: 'buy' },
    { label: 'Shortlet', value: 'shortlet', path: 'short-lets', defaultIntent: 'short-let' },
  ];

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'short-let') {
      setSelectedCategory('shortlet');
    }
  };

  const handleCategoryChange = (catValue) => {
    setSelectedCategory(catValue);
    const catObj = categories.find((c) => c.value === catValue);
    if (catObj) {
      setActiveTab(catObj.defaultIntent);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();

    const currentCatObj = categories.find((c) => c.value === selectedCategory);
    const targetPath = currentCatObj ? currentCatObj.path : 'properties';

    const queryParams = new URLSearchParams({
      category: selectedCategory,
      intent: activeTab,
      state,
      city,
      ...(budget ? { maxPrice: budget } : {}),
    }).toString();

    navigate(`/listings/${targetPath}?${queryParams}`);
  };

  return (
    <section className="relative rounded-3xl bg-slate-950 text-white p-6 sm:p-10 md:p-14 overflow-hidden shadow-2xl border border-white/10">
      {/* PHOTO BACKGROUND */}
      {Object.entries(SITE_IMAGES.hero).map(([tab, src]) => (
        <SiteImage
          key={tab}
          src={src}
          eager
          className={`transition-opacity duration-700 motion-reduce:transition-none ${
            activeTab === tab ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/50 to-slate-950/30 pointer-events-none" />

      <div className="max-w-3xl space-y-3 relative z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/30 text-brand-400 text-xs font-mono font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>INSTANT NIGERIAN REAL ESTATE MATCH</span>
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
          Find Your Ideal Space: <br />
          <span className="bg-gradient-to-r from-brand-400 via-emerald-400 to-sky-400 bg-clip-text text-transparent">
            Across Any State in Nigeria
          </span>
        </h1>
        <p className="text-slate-200 text-xs sm:text-sm max-w-2xl font-normal leading-relaxed">
          Search residential properties, commercial spaces, land plots, and shortlets tailored to your budget and preferred location.
        </p>
      </div>

      {/* FULLY TRANSPARENT GLASSMORPHIC SEARCH PANEL */}
      <form onSubmit={handleSearch} className="mt-8 bg-slate-950/40 backdrop-blur-md text-white p-4 sm:p-6 rounded-3xl shadow-2xl max-w-5xl relative z-10 space-y-4 border border-white/20">
        
        {/* TAB STRIP */}
        <div className="inline-flex items-center gap-2 p-1.5 rounded-2xl bg-black/30 border border-white/10">
          {[
            { id: 'buy', label: 'Buy' },
            { id: 'rent', label: 'Rent' },
            { id: 'short-let', label: 'Short-Let' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/40 scale-105'
                  : 'bg-white/10 hover:bg-white/20 text-white border border-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* INPUTS GRID WITH GLASSFIELDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-200 mb-1">State</label>
            <div className="flex items-center gap-2 border border-white/20 rounded-xl px-3 py-2 bg-black/30 backdrop-blur-xs focus-within:border-brand-400 transition-colors">
              <MapPin className="w-4 h-4 text-brand-400 shrink-0" />
              <input
                type="text"
                placeholder="e.g. Lagos, Abuja"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full text-xs font-semibold bg-transparent outline-none text-white placeholder-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-200 mb-1">City / Area</label>
            <div className="flex items-center gap-2 border border-white/20 rounded-xl px-3 py-2 bg-black/30 backdrop-blur-xs focus-within:border-brand-400 transition-colors">
              <MapPin className="w-4 h-4 text-brand-400 shrink-0" />
              <input
                type="text"
                placeholder="e.g. Lekki, Maitama"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full text-xs font-semibold bg-transparent outline-none text-white placeholder-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-200 mb-1">Property Category</label>
            <div className="flex items-center gap-2 border border-white/20 rounded-xl px-3 py-2 bg-black/30 backdrop-blur-xs focus-within:border-brand-400 transition-colors">
              <Home className="w-4 h-4 text-brand-400 shrink-0" />
              <select 
                value={selectedCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full text-xs font-semibold bg-transparent outline-none cursor-pointer capitalize text-white [&>option]:bg-slate-900 [&>option]:text-white"
              >
                {categories.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-200 mb-1">Max Budget (₦)</label>
            <div className="flex items-center gap-2 border border-white/20 rounded-xl px-3 py-2 bg-black/30 backdrop-blur-xs focus-within:border-brand-400 transition-colors">
              <Banknote className="w-4 h-4 text-brand-400 shrink-0" />
              <input
                type="number"
                placeholder="e.g. 50000000"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full text-xs font-semibold bg-transparent outline-none text-white placeholder-slate-400"
              />
            </div>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full bg-brand-600 hover:bg-brand-500 text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 text-xs shadow-lg shadow-brand-600/30 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>Search Properties</span>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}