import React, { useState, useEffect } from 'react';
import { Heart, MapPin, Trash2, ArrowRight, Search, Home } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export function AsaMariaFavoritesPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState([]);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem('asa_favorites') || '[]');
    setFavorites(saved);
  }, []);

  const removeFavorite = (id) => {
    const updated = favorites.filter((item) => (item._id || item.id) !== id);
    setFavorites(updated);
    localStorage.setItem('asa_favorites', JSON.stringify(updated));
  };

  const filteredFavorites = favorites.filter((item) => {
    const categoryMatch = activeTab === 'ALL' || item.category === activeTab;
    const searchMatch =
      item.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location?.toLowerCase().includes(searchQuery.toLowerCase());
    return categoryMatch && searchMatch;
  });

  return (
    <div className="space-y-8 pb-16 max-w-7xl mx-auto p-4 sm:p-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-rose-950 via-slate-900 to-slate-900 p-8 rounded-3xl text-white shadow-2xl">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-rose-300 text-xs font-medium mb-2">
            <Heart className="w-3.5 h-3.5 fill-rose-400" />
            <span>Personal Watchlist</span>
          </div>
          <h1 className="text-3xl font-extrabold">Saved Favorites</h1>
          <p className="text-slate-400 text-sm mt-1">
            Keep track of properties you like and view details anytime.
          </p>
        </div>
        <div className="px-5 py-3 bg-white/10 rounded-2xl text-center">
          <span className="block text-xs text-slate-300 font-mono">Saved Items</span>
          <span className="text-2xl font-black text-rose-400">{favorites.length}</span>
        </div>
      </div>

      {/* FILTER & SEARCH */}
      <div className="flex flex-col md:flex-row justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {['ALL', 'residential', 'commercial', 'land', 'shortlet'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-2xl text-xs font-bold capitalize whitespace-nowrap transition-all ${
                activeTab === tab ? 'bg-slate-900 text-white' : 'bg-white border text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search saved properties..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-2xl text-xs outline-none focus:border-slate-800"
          />
        </div>
      </div>

      {/* FAVORITES GRID */}
      {filteredFavorites.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-4">
          <Heart className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-lg font-bold text-slate-800">No saved favorites</h3>
          <p className="text-xs text-slate-500">
            Click the heart icon on any listing card to save items here.
          </p>
          <Link
            to="/listings/all"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl"
          >
            Explore Marketplace
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFavorites.map((item) => {
            const id = item._id || item.id;
            return (
              <div key={id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm flex flex-col justify-between">
                <div>
                  <div className="h-48 relative overflow-hidden bg-slate-100">
                    <img
                      src={item.images?.[0] || item.image || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=600&q=80'}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={() => removeFavorite(id)}
                      className="absolute top-3 right-3 p-2 rounded-full bg-white text-rose-600 shadow-md"
                    >
                      <Heart className="w-4 h-4 fill-rose-600" />
                    </button>
                  </div>
                  <div className="p-5 space-y-2">
                    <h3 className="text-base font-bold text-slate-900 line-clamp-1">{item.title}</h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" /> {item.location}
                    </p>
                    <p className="text-lg font-black text-slate-900 font-mono mt-2">
                      ₦{Number(item.price).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-0 flex gap-2">
                  <button
                    onClick={() => navigate(`/listings/${item.category || 'properties'}/${id}`)}
                    className="flex-1 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <span>View Details</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => removeFavorite(id)}
                    className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl border border-slate-200"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}