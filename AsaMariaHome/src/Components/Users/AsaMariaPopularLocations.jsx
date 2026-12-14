import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, ArrowUpRight, Loader2, Building2 } from 'lucide-react';
import { getPublicPropertiesApi } from '../../api/users/publicProperties.api';

// Fallback high-quality images mapped to common Nigerian states
const STATE_IMAGE_MAP = {
  Lagos: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=1000&auto=format&fit=crop&q=80',
  Abuja: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=1000&auto=format&fit=crop&q=80',
  Rivers: 'https://images.unsplash.com/photo-1512915922686-57c11dde9b6b?w=1000&auto=format&fit=crop&q=80',
  Oyo: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1000&auto=format&fit=crop&q=80',
  Ogun: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1000&auto=format&fit=crop&q=80',
  Enugu: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=1000&auto=format&fit=crop&q=80',
};

const DEFAULT_STATE_IMAGE = 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1000&auto=format&fit=crop&q=80';

export function AsaMariaPopularLocations() {
  const navigate = useNavigate();
  const [topLocations, setTopLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAndGroupLocations = async () => {
      try {
        setLoading(true);
        const response = await getPublicPropertiesApi({});
        const properties = Array.isArray(response) 
          ? response 
          : response.data || [];

        // Group properties dynamically by state/location name
        const stateGroups = {};

        properties.forEach((prop) => {
          // Extract state name safely from backend fields
          const rawState = prop.state || prop.location || prop.city || '';
          if (!rawState) return;

          // Normalize name (e.g., "Lagos State" -> "Lagos")
          const cleanStateName = rawState
            .replace(/state/i, '')
            .replace(/fct/i, '')
            .trim();

          if (!cleanStateName) return;

          // Format clean title (Capitalized)
          const formattedName = cleanStateName.charAt(0).toUpperCase() + cleanStateName.slice(1);

          if (!stateGroups[formattedName]) {
            stateGroups[formattedName] = {
              searchState: formattedName,
              city: `${formattedName} State`,
              count: 0,
              // Use custom property image if available, else standard fallback map
              img: prop.image || prop.images?.[0] || STATE_IMAGE_MAP[formattedName] || DEFAULT_STATE_IMAGE
            };
          }

          stateGroups[formattedName].count += 1;
        });

        // Convert object to array, filter out 0 count states, and sort by most listed
        const sortedActiveStates = Object.values(stateGroups)
          .filter((loc) => loc.count > 0)
          .sort((a, b) => b.count - a.count);

        setTopLocations(sortedActiveStates);
      } catch (err) {
        console.error('Error fetching popular locations:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAndGroupLocations();
  }, []);

  if (loading) {
    return (
      <div className="my-16 py-12 flex flex-col items-center justify-center gap-3 text-slate-500 font-semibold text-xs">
        <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
        <span>Analyzing popular property locations...</span>
      </div>
    );
  }

  // If no properties are listed at all across any state
  if (topLocations.length === 0) {
    return null; // Or return an empty state container if preferred
  }

  return (
    <section className="space-y-6 my-16">
      <div className="border-b border-slate-100 pb-4">
        <span className="text-xs font-mono text-brand-600 uppercase font-bold">— Active Locations</span>
        <h2 className="text-2xl font-extrabold text-slate-900 mt-1">Most Listed Locations</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {topLocations.map((loc, idx) => (
          <div
            key={idx}
            onClick={() => navigate(`/listings/all?state=${encodeURIComponent(loc.searchState)}`)}
            className="relative rounded-3xl overflow-hidden h-72 sm:h-80 group cursor-pointer shadow-md hover:shadow-xl transition-all border border-slate-200 bg-slate-950 flex items-center justify-center"
          >
            {/* Background image */}
            <img 
              src={loc.img} 
              alt={loc.city} 
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-80" 
            />

            {/* Dark gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent z-10" />

            {/* Location content */}
            <div className="absolute bottom-5 left-5 right-5 text-white flex items-end justify-between z-20">
              <div>
                <p className="text-xs font-mono text-brand-300 font-bold flex items-center gap-1.5 bg-brand-950/60 backdrop-blur-md px-2.5 py-1 rounded-full w-fit mb-2 border border-brand-500/30">
                  <MapPin className="w-3.5 h-3.5 text-brand-400" /> 
                  <span>{loc.count} {loc.count === 1 ? 'Listing' : 'Listings'}</span>
                </p>
                <h3 className="text-xl font-black">{loc.city}</h3>
              </div>

              <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white group-hover:bg-brand-600 transition-colors shadow-lg shrink-0">
                <ArrowUpRight className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}