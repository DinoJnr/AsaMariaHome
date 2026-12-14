import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { 
  Search, 
  MapPin, 
  ShieldCheck, 
  Heart, 
  Sparkles, 
  SlidersHorizontal,
  Home,
  Trees,
  CalendarDays,
  Briefcase,
  Mic2,
  X,
  Loader2,
  Tag,
  Layers
} from 'lucide-react';
import { getPublicPropertiesApi } from '../../api/users/publicProperties.api';
import { AsaMariaFooter } from './AsaMariaFooter';

const VERTICALS = [
  { id: 'buy-houses', label: 'Buy Houses', path: '/listings/buy-houses', icon: Home },
  { id: 'buy-land', label: 'Buy Land & Plots', path: '/listings/buy-land', icon: Trees },
  { id: 'properties', label: 'House Rentals', path: '/listings/properties', icon: Home },
  { id: 'short-lets', label: 'Short-Lets', path: '/listings/short-lets', icon: CalendarDays },
  { id: 'office-spaces', label: 'Office Spaces', path: '/listings/office-spaces', icon: Briefcase },
  { id: 'studios', label: 'Studios & Media', path: '/listings/studios', icon: Mic2 },
  { id: 'recreation', label: 'Parks & Venues', path: '/listings/recreation', icon: Trees },
];

export function AsaMariaHomeAllPropertyListingPage() {
  const navigate = useNavigate();
  const { category: routeCategory } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const queryParam = searchParams.get('q') || '';
  const stateParam = searchParams.get('state') || '';
  const cityParam = searchParams.get('city') || '';
  const priceParam = searchParams.get('price') || 'all';
  const categoryParam = searchParams.get('category') || routeCategory || 'all';

  const [searchInput, setSearchInput] = useState(queryParam);
  const [properties, setProperties] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [sortBy, setSortBy] = useState('featured');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [categoryParam, queryParam, stateParam, cityParam, priceParam]);

  useEffect(() => {
    const fetchMarketplaceListings = async () => {
      try {
        setLoading(true);
        setError('');
        
        const apiParams = {
          category: categoryParam !== 'all' ? categoryParam : undefined,
          q: queryParam || undefined,
          state: stateParam || undefined,
          city: cityParam || undefined,
          price: priceParam !== 'all' ? priceParam : undefined,
          sortBy,
        };

        const response = await getPublicPropertiesApi(apiParams);
        setProperties(response.data || response || []);
      } catch (err) {
        console.error('Failed to fetch marketplace properties:', err);
        setError('Unable to load properties at this time. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchMarketplaceListings();
  }, [categoryParam, queryParam, stateParam, cityParam, priceParam, sortBy]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    if (searchInput.trim()) {
      newParams.set('q', searchInput.trim());
    } else {
      newParams.delete('q');
    }
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const toggleFavorite = (e, id) => {
    e.stopPropagation();
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCardClick = (category, id) => {
    const selectedCategory = category || routeCategory || 'properties';
    navigate(`/listings/${selectedCategory}/${id}`);
  };

  const currentCategoryObj = VERTICALS.find((v) => v.id === categoryParam);
  const activeCategoryTitle = currentCategoryObj ? currentCategoryObj.label : 'All Properties';

  return (
    <div className="w-full min-w-0 px-4 sm:px-6 py-6 space-y-8 font-sans text-slate-800">
      {/* HEADER & SEARCH */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-mono font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>VERIFIED NIGERIAN MARKETPLACE</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            {activeCategoryTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Showing verified listings with instant escrow safety.
          </p>
        </div>

        <form 
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-2 bg-white border border-slate-300 rounded-2xl px-4 py-2.5 shadow-sm w-full md:w-80 focus-within:border-brand-600 transition-colors"
        >
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Search listings..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full text-xs font-medium text-slate-900 outline-none bg-transparent"
          />
          <button type="submit" className="hidden">Search</button>
        </form>
      </div>

      {/* ACTIVE FILTERS */}
      {(stateParam || cityParam || priceParam !== 'all' || queryParam) && (
        <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs font-semibold">
          <span className="text-slate-500">Active Filters:</span>
          {stateParam && <span className="bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700">State: {stateParam}</span>}
          {cityParam && <span className="bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700">City: {cityParam}</span>}
          {priceParam !== 'all' && <span className="bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700">Price: {priceParam}</span>}
          {queryParam && <span className="bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700">Keyword: "{queryParam}"</span>}
          
          <button onClick={clearFilters} className="ml-auto text-rose-600 hover:underline flex items-center gap-1 font-bold cursor-pointer">
            <X className="w-3.5 h-3.5" /> Clear All
          </button>
        </div>
      )}

      {/* TOOLBAR */}
      <div className="flex items-center justify-between text-xs font-semibold text-slate-500 px-1">
        <span className="font-mono text-slate-700">
          Showing <strong className="text-brand-600 font-black">{properties.length}</strong> Listings
        </span>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-brand-600" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 outline-none cursor-pointer"
          >
            <option value="featured">Sort by: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* PROPERTY GRID */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="flex items-center gap-3 text-slate-500 text-sm">
            <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
            <span>Fetching live marketplace properties...</span>
          </div>
        </div>
      ) : properties.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-300 space-y-3">
          <p className="text-slate-500 font-medium text-sm">
            No properties found matching your criteria.
          </p>
          <button onClick={clearFilters} className="text-xs font-bold text-brand-600 hover:underline cursor-pointer">
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {properties.map((item) => {
            const propId = item._id || item.id;
            const isFav = favorites.includes(propId);

            // 1. DEAL TYPE: Strictly "Sale" or "Rent" (Default: "Sale")
            const dealType = item.listingType || "Sale";
            const isRent = dealType.toLowerCase() === "rent";

            // 2. CATEGORY: "residential", "commercial", "land", "shortlet"
            const categoryName = item.category || "residential";

            return (
              <div
                key={propId}
                onClick={() => handleCardClick(categoryName, propId)}
                className="group bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col cursor-pointer"
              >
                {/* CARD IMAGE CONTAINER */}
                <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                  <img
                    src={item.images?.[0] || item.image || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=600&q=80'}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  
                  {/* BOTH BADGES: DEAL TYPE (FOR SALE / FOR RENT) + CATEGORY */}
                  <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                    {/* DEAL TYPE BADGE (Sale vs Rent) */}
                    <span className={`px-2.5 py-1 rounded-lg text-white text-[10px] font-extrabold uppercase tracking-wider shadow-sm ${
                      isRent ? 'bg-amber-600' : 'bg-emerald-600'
                    }`}>
                      {isRent ? 'For Rent' : 'For Sale'}
                    </span>

                    {/* CATEGORY BADGE (residential, commercial, land, shortlet) */}
                    <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider">
                      {categoryName}
                    </span>
                  </div>

                  {/* FAVORITE BUTTON */}
                  <button
                    type="button"
                    onClick={(e) => toggleFavorite(e, propId)}
                    className="absolute top-3 right-3 p-2 rounded-full bg-white/80 backdrop-blur-md hover:bg-white text-slate-700 transition-colors shadow-xs z-10 cursor-pointer"
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`} />
                  </button>
                </div>

                {/* CARD CONTENT */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 mb-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                      <span className="truncate">{item.location || `${item.city || ''}, ${item.state || ''}`}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-brand-600 transition-colors">
                      {item.title}
                    </h3>
                  </div>

                  {/* PRICE DISPLAY WITH RENTAL / SALE SUFFIX */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="w-full">
                      <span className="text-[10px] text-slate-400 font-mono uppercase block">
                        {isRent ? 'Rental Rate' : 'Outright Price'}
                      </span>
                      <span className="text-base font-black text-brand-600 truncate block">
                        {item.formattedPrice || `₦${Number(item.price || 0).toLocaleString()}`}
                        <span className="text-xs font-normal text-slate-500 ml-1">
                          {isRent ? '/yr' : ''}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AsaMariaFooter />
    </div>
  );
}