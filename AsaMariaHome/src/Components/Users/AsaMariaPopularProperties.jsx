import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, ArrowRight, Heart } from 'lucide-react';
import { getPublicPropertiesApi } from '../../api/users/publicProperties.api';

export function AsaMariaPopularProperties() {
  const navigate = useNavigate();
  const [properties, setProperties] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState([]);

  useEffect(() => {
    // Load favorites from localStorage
    const saved = JSON.parse(localStorage.getItem('asa_favorites') || '[]');
    setFavoriteIds(saved.map((item) => item._id || item.id));

    // Fetch popular properties from backend
    getPublicPropertiesApi({ sortBy: 'featured' })
      .then((res) => setProperties((res.data || res || []).slice(0, 3)))
      .catch((err) => console.error(err));
  }, []);

  const toggleFavorite = (e, prop) => {
    e.stopPropagation();
    const id = prop._id || prop.id;
    let saved = JSON.parse(localStorage.getItem('asa_favorites') || '[]');

    if (favoriteIds.includes(id)) {
      saved = saved.filter((item) => (item._id || item.id) !== id);
      setFavoriteIds(favoriteIds.filter((favId) => favId !== id));
    } else {
      saved.push(prop);
      setFavoriteIds([...favoriteIds, id]);
    }

    localStorage.setItem('asa_favorites', JSON.stringify(saved));
  };

  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between border-b border-slate-100 pb-4">
        <div>
          <span className="text-xs font-mono text-brand-600 uppercase font-bold">— Premium Listings</span>
          <h2 className="text-2xl font-extrabold text-slate-900 mt-1">Discover Popular Properties</h2>
        </div>
        <button
          onClick={() => navigate('/listings/all')}
          className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
        >
          Explore All <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {properties.map((prop) => {
          const propId = prop._id || prop.id;
          const isFav = favoriteIds.includes(propId);

          return (
            <div
              key={propId}
              onClick={() => navigate(`/listings/${prop.category || 'properties'}/${propId}`)}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition-all group cursor-pointer flex flex-col justify-between"
            >
              <div className="h-52 bg-slate-100 relative overflow-hidden">
                <img
                  src={prop.images?.[0] || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&auto=format&fit=crop&q=80'}
                  alt={prop.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
                <span className="absolute top-3 left-3 bg-slate-900/90 text-white text-[10px] font-mono font-bold uppercase px-3 py-1 rounded-lg">
                  {prop.category || 'Property'}
                </span>
                <button
                  onClick={(e) => toggleFavorite(e, prop)}
                  className="absolute top-3 right-3 p-2 rounded-full bg-white/80 hover:bg-white text-slate-700"
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                </button>
              </div>

              <div className="p-5 space-y-2">
                <p className="text-xl font-extrabold text-brand-700 font-mono">
                  ₦{Number(prop.price).toLocaleString()}
                </p>
                <h3 className="font-bold text-slate-800 text-base group-hover:text-brand-600 transition-colors line-clamp-1">
                  {prop.title}
                </h3>
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                  <span className="truncate">{prop.location}</span>
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}