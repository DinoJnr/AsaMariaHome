import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Sparkles, 
  MapPin, 
  ArrowUpRight, 
  Loader2, 
  ShieldCheck, 
  Bed, 
  Bath, 
  Square 
} from 'lucide-react';
import { getPublicPropertiesApi } from '../../api/users/publicProperties.api';

export function AsaMariaNewListings({ limit = 6 }) {
  const navigate = useNavigate();
  const [newListings, setNewListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNewListings = async () => {
      try {
        setLoading(true);
        const response = await getPublicPropertiesApi({});
        const properties = Array.isArray(response) 
          ? response 
          : response.data || [];

        // Sort properties by newest date (createdAt / updatedAt / id)
        const sorted = [...properties].sort((a, b) => {
          const dateA = new Date(a.createdAt || a.dateListed || 0);
          const dateB = new Date(b.createdAt || b.dateListed || 0);
          return dateB - dateA;
        });

        // Limit the number of recent items shown on the home section
        setNewListings(sorted.slice(0, limit));
      } catch (err) {
        console.error('Failed to fetch new listings:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchNewListings();
  }, [limit]);

  if (loading) {
    return (
      <div className="my-16 py-12 flex flex-col items-center justify-center gap-3 text-slate-500 font-semibold text-xs">
        <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
        <span>Fetching newest listings...</span>
      </div>
    );
  }

  if (newListings.length === 0) {
    return null;
  }

  return (
    <section className="space-y-6 my-16">
      {/* SECTION HEADER */}
      <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
        <div>
          <span className="text-xs font-mono text-brand-600 uppercase font-bold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> — Just Added
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 mt-1">Newest Listings</h2>
        </div>

        <button
          onClick={() => navigate('/listings/all')}
          className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700 transition-colors"
        >
          <span>View All Listings</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* NEW LISTINGS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {newListings.map((property) => {
          const propId = property._id || property.id;
          const image = property.images?.[0] || property.image || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&auto=format&fit=crop&q=80';
          const price = property.formattedPrice || (property.price ? `₦${Number(property.price).toLocaleString()}` : 'Contact for Price');
          const location = property.location || `${property.city || ''}, ${property.state || ''}`.trim() || 'Nigeria';
          const specs = property.specs || property.specifications || {};

          return (
            <div
              key={propId}
              onClick={() => navigate(`/properties/${property.category || 'properties'}/${propId}`)}
              className="group bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col"
            >
              {/* IMAGE CONTAINER */}
              <div className="relative h-60 w-full overflow-hidden bg-slate-950 flex items-center justify-center">
                <img
                  src={image}
                  alt={property.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                
                {/* NEW BADGE */}
                <div className="absolute top-3 left-3 bg-brand-600 text-white text-[10px] font-mono font-bold uppercase px-3 py-1 rounded-full shadow-md flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> New
                </div>

                {/* ESCROW BADGE */}
                {(property.escrowProtected ?? true) && (
                  <div className="absolute top-3 right-3 bg-slate-900/80 backdrop-blur-md text-emerald-400 text-[10px] font-bold px-2.5 py-1 rounded-full border border-emerald-500/30 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Escrow
                  </div>
                )}
              </div>

              {/* CARD DETAILS */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono font-bold text-brand-600 uppercase bg-brand-50 px-2.5 py-0.5 rounded-md">
                    {property.category || 'Property'}
                  </span>
                  
                  <h3 className="text-base font-extrabold text-slate-900 line-clamp-1 group-hover:text-brand-600 transition-colors">
                    {property.title}
                  </h3>

                  <div className="flex items-center gap-1 text-xs text-slate-500 font-medium line-clamp-1">
                    <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                    <span>{location}</span>
                  </div>
                </div>

                {/* SPECS SNIPPET */}
                {(specs.bedrooms !== undefined || specs.bathrooms !== undefined || specs.size) && (
                  <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 pt-2 border-t border-slate-100">
                    {specs.bedrooms !== undefined && (
                      <div className="flex items-center gap-1">
                        <Bed className="w-4 h-4 text-slate-400" />
                        <span>{specs.bedrooms} Beds</span>
                      </div>
                    )}
                    {specs.bathrooms !== undefined && (
                      <div className="flex items-center gap-1">
                        <Bath className="w-4 h-4 text-slate-400" />
                        <span>{specs.bathrooms} Baths</span>
                      </div>
                    )}
                    {specs.size && (
                      <div className="flex items-center gap-1">
                        <Square className="w-4 h-4 text-slate-400" />
                        <span>{specs.size}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* PRICE & ACTION */}
                <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Price</span>
                    <span className="text-lg font-black text-brand-600">{price}</span>
                  </div>

                  <div className="w-9 h-9 rounded-2xl bg-slate-100 group-hover:bg-brand-600 group-hover:text-white text-slate-700 flex items-center justify-center transition-colors">
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}