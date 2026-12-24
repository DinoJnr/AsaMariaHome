import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  Building2, 
  UploadCloud, 
  MapPin, 
  X, 
  CheckCircle2, 
  ArrowLeft, 
  Layers, 
  ShieldCheck, 
  Sparkles,
  Zap,
  Trees,
  Loader2,
  AlertCircle,
  Percent
} from 'lucide-react';
import { 
  createPropertyApi, 
  getAgentPropertyByIdApi, 
  updatePropertyApi 
} from '../../api/agent/agentProperties.api';

export function AsaMariaAddProperty() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [propertyCategory, setPropertyCategory] = useState('residential');
  const [listingType, setListingType] = useState('Sale');

  const [formData, setFormData] = useState({
    title: '',
    state: '',
    city: '',
    location: '',
    price: '',
    commissionRate: '9', // Default 9%
    description: '',
    bedrooms: '3',
    bathrooms: '3',
    furnishing: 'semi-furnished',
    spaceSqFt: '',
    floors: '1',
    parkingSpaces: '5',
    plotSize: '',
    titleDocument: 'C of O',
  });

  const [selectedFeatures, setSelectedFeatures] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [rawImageFiles, setRawImageFiles] = useState([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const featureOptionsMap = {
    residential: ['Swimming Pool', '24/7 Security', 'Gym', 'Boys Quarter (BQ)', 'Solar / Inverter System', 'Elevator', 'Water Treatment Plant', 'CCTV Cameras'],
    commercial: ['Central AC', '24/7 Power Supply', 'Elevator', 'Basement Parking', 'Fire Safety System', 'Fiber Optic Internet', 'Security Patrol', 'Conference Room'],
    land: ['Dry Land', 'Fenced Ground', 'Paved Access Road', 'Drainage System', 'Corner Piece', 'Survey Plan Available', 'Instant Allocation', 'Electricity Nearby'],
    shortlet: ['Free High-Speed Wi-Fi', 'Daily Cleaning Service', 'Smart TV / Netflix', 'Fully Equipped Kitchen', '24/7 Power', 'Swimming Pool', 'Washing Machine', 'Airport Pickup']
  };

  useEffect(() => {
    if (isEditMode) {
      setIsLoadingDetails(true);
      getAgentPropertyByIdApi(id)
        .then((res) => {
          const data = res.data || res;
          
          // Correctly fetch rate from agencyFeePercentage or fallback to commissionRate
          const existingRate = data.agencyFeePercentage ?? data.commissionRate ?? 9;

          setFormData({
            title: data.title || '',
            state: data.state || '',
            city: data.city || '',
            location: data.location || '',
            price: data.price || '',
            commissionRate: String(existingRate),
            description: data.description || '',
            bedrooms: data.bedrooms || '3',
            bathrooms: data.bathrooms || '3',
            furnishing: data.furnishing || 'semi-furnished',
            spaceSqFt: data.spaceSqFt || '',
            floors: data.floors || '1',
            parkingSpaces: data.parkingSpaces || '5',
            plotSize: data.plotSize || '',
            titleDocument: data.titleDocument || 'C of O',
          });
          setPropertyCategory(data.category || 'residential');
          setListingType(data.listingType || 'Sale');
          setSelectedFeatures(data.features || []);
          setImagePreviews(data.images || []);
        })
        .catch((err) => {
          setErrorMessage(err.response?.data?.message || 'Failed to fetch property details.');
        })
        .finally(() => {
          setIsLoadingDetails(false);
        });
    }
  }, [id, isEditMode]);

  const handleFeatureToggle = (feature) => {
    setSelectedFeatures((prev) => 
      prev.includes(feature) ? prev.filter((f) => f !== feature) : [...prev, feature]
    );
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    if (files.length) {
      const mockPreviewUrls = files.map((file) => URL.createObjectURL(file));
      setImagePreviews((prev) => [...prev, ...mockPreviewUrls]);
      setRawImageFiles((prev) => [...prev, ...files]);
    }
  };

  const handleRemoveImage = (indexToRemove) => {
    setImagePreviews((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setRawImageFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleMoveImage = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= imagePreviews.length) return;
    const swap = (arr) => {
      const copy = [...arr];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    };
    setImagePreviews((prev) => swap(prev));
    setRawImageFiles((prev) => (prev.length === imagePreviews.length ? swap(prev) : prev));
  };

  const handleSetAsCover = (index) => {
    if (index === 0) return;
    handleMoveImage(index, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');

    const payload = {
      ...formData,
      commissionRate: Math.min(Number(formData.commissionRate) || 9, 9),
      category: propertyCategory,
      listingType,
      features: selectedFeatures,
    };

    try {
      if (isEditMode) {
        await updatePropertyApi(id, { ...payload, images: imagePreviews });
      } else {
        await createPropertyApi(payload, rawImageFiles);
      }
      navigate('/agent/properties');
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || 'Failed to save property listing.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Fee Calculations for live preview
  const priceVal = Number(formData.price) || 0;
  const rateVal = Math.min(Number(formData.commissionRate) || 0, 9);
  const totalAgencyFee = (priceVal * rateVal) / 100;
  const platformEarnings = totalAgencyFee * 0.05;
  const agentNetEarnings = totalAgencyFee * 0.95;

  if (isLoadingDetails) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <div className="flex items-center gap-3 text-slate-400 text-sm">
          <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
          <span>Loading property details...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row font-sans">
      <main className="flex-1 p-4 lg:p-8 pt-20 lg:pt-8 max-w-5xl mx-auto w-full space-y-8">
        
        {/* HEADER */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <button 
              type="button" 
              onClick={() => navigate('/agent/properties')}
              className="p-2 text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-xl transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl lg:text-2xl font-extrabold text-white tracking-tight">
                {isEditMode ? 'Edit Property Listing' : 'Add New Property Listing'}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Set property parameters, photos, and agency fee splits.
              </p>
            </div>
          </div>
        </div>

        {errorMessage && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-center gap-3 text-rose-400 text-xs">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* STEP 1: CATEGORY SELECTION */}
          <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider font-mono flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" />
              <span>1. Select Property Type</span>
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { id: 'residential', label: 'Residential', desc: 'Duplex, Flat, Terrace', icon: Building2 },
                { id: 'commercial', label: 'Commercial', desc: 'Offices, Shops, Warehouses', icon: ShieldCheck },
                { id: 'land', label: 'Land', desc: 'Plots, Acres, Farmland', icon: Trees },
                { id: 'shortlet', label: 'Shortlet', desc: 'Serviced Apartments, Villas', icon: Sparkles },
              ].map((cat) => {
                const Icon = cat.icon;
                const isSelected = propertyCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setPropertyCategory(cat.id);
                      setSelectedFeatures([]);
                      if (cat.id === 'shortlet') setListingType('Shortlet');
                    }}
                    className={`p-4 rounded-xl text-left border transition-all flex flex-col justify-between space-y-3 ${
                      isSelected 
                        ? 'bg-amber-500/10 border-amber-500 text-white shadow-lg shadow-amber-500/10' 
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${isSelected ? 'text-amber-400' : 'text-slate-500'}`} />
                    <div>
                      <p className="text-xs font-bold text-slate-100">{cat.label}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">{cat.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {propertyCategory !== 'shortlet' && (
              <div className="flex items-center gap-3 pt-2">
                <span className="text-xs text-slate-400 font-medium">Listing Deal Type:</span>
                <div className="flex items-center p-1 bg-slate-950 border border-slate-800 rounded-xl">
                  {['Sale', 'Rent'].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setListingType(type)}
                      className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
                        listingType === type 
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-md' 
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      For {type}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* STEP 2: OVERVIEW & PRICING */}
          <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider font-mono flex items-center gap-2">
              <Building2 className="w-4 h-4 text-amber-400" />
              <span>2. Overview, Price & Agency Fee</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Property Title</label>
                <input
                  type="text"
                  placeholder="e.g. Executive 4 Bedroom Fully Detached Duplex"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">State</label>
                <input
                  type="text"
                  placeholder="e.g. Lagos"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">City / Area</label>
                <input
                  type="text"
                  placeholder="e.g. Ikeja"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-medium text-slate-300">Full Address</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    placeholder="e.g. Admiralty Way, Lekki Phase 1"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Property Price (₦)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-amber-400 text-xs">₦</span>
                  <input
                    type="number"
                    placeholder="100000000"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full pl-8 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 font-mono focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>
              </div>

              {/* Commission Rate (%) */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Agency Commission Rate (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="9"
                    placeholder="9"
                    value={formData.commissionRate}
                    onChange={(e) => setFormData({ ...formData, commissionRate: e.target.value })}
                    className="w-full pl-4 pr-9 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 font-mono focus:outline-none focus:border-amber-500"
                    required
                  />
                  <Percent className="w-3.5 h-3.5 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                </div>
                <p className="text-[10px] text-slate-500">Standard max rate is capped at 9%.</p>
              </div>

            </div>

            {/* LIVE FEE SPLIT PREVIEW */}
            {priceVal > 0 && (
              <div className="mt-3 p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2 font-mono text-xs">
                <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  Commission Breakdown ({rateVal}%)
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Total Agency Fee:</span>
                  <span className="font-bold text-slate-100">₦{totalAgencyFee.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-amber-400">
                  <span>Platform Charge (5% of Agency Fee):</span>
                  <span>₦{platformEarnings.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-emerald-400 pt-1 border-t border-slate-800 font-bold">
                  <span>Agent Net Earnings (95% of Agency Fee):</span>
                  <span>₦{agentNetEarnings.toLocaleString()}</span>
                </div>
              </div>
            )}
          </div>

          {/* STEP 3: SPECIFICATIONS */}
          <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider font-mono flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span>3. Property Specifications</span>
            </h2>

            {(propertyCategory === 'residential' || propertyCategory === 'shortlet') && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Bedrooms</label>
                  <select
                    value={formData.bedrooms}
                    onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  >
                    {[1, 2, 3, 4, 5, 6, '7+'].map((num) => (
                      <option key={num} value={num}>{num} Bedrooms</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Bathrooms</label>
                  <select
                    value={formData.bathrooms}
                    onChange={(e) => setFormData({ ...formData, bathrooms: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  >
                    {[1, 2, 3, 4, 5, 6, '7+'].map((num) => (
                      <option key={num} value={num}>{num} Bathrooms</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Furnishing State</label>
                  <select
                    value={formData.furnishing}
                    onChange={(e) => setFormData({ ...formData, furnishing: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500 capitalize"
                  >
                    <option value="furnished">Fully Furnished</option>
                    <option value="semi-furnished">Semi Furnished</option>
                    <option value="un-furnished">Unfurnished</option>
                  </select>
                </div>
              </div>
            )}

            {propertyCategory === 'commercial' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Floor Area (Sqm)</label>
                  <input
                    type="number"
                    placeholder="e.g. 450"
                    value={formData.spaceSqFt}
                    onChange={(e) => setFormData({ ...formData, spaceSqFt: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Floors in Building</label>
                  <input
                    type="number"
                    placeholder="e.g. 3"
                    value={formData.floors}
                    onChange={(e) => setFormData({ ...formData, floors: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Parking Capacity (Cars)</label>
                  <input
                    type="number"
                    placeholder="e.g. 10"
                    value={formData.parkingSpaces}
                    onChange={(e) => setFormData({ ...formData, parkingSpaces: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            )}

            {propertyCategory === 'land' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Plot Size / Measurement</label>
                  <input
                    type="text"
                    placeholder="e.g. 600 Sqm or 2 Acres"
                    value={formData.plotSize}
                    onChange={(e) => setFormData({ ...formData, plotSize: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Title / Legal Document</label>
                  <select
                    value={formData.titleDocument}
                    onChange={(e) => setFormData({ ...formData, titleDocument: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  >
                    <option value="C of O">Certificate of Occupancy (C of O)</option>
                    <option value="Governor's Consent">Governor's Consent</option>
                    <option value="Gazette">Gazetted</option>
                    <option value="Deed of Assignment">Deed of Assignment</option>
                    <option value="Excision">Excision in Process</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* STEP 4: FEATURES */}
          <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider font-mono flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-sky-400" />
              <span>4. Features & Amenities ({propertyCategory})</span>
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {featureOptionsMap[propertyCategory]?.map((feature) => {
                const isChecked = selectedFeatures.includes(feature);
                return (
                  <button
                    key={feature}
                    type="button"
                    onClick={() => handleFeatureToggle(feature)}
                    className={`p-3 rounded-xl border text-xs text-left flex items-center justify-between transition-all ${
                      isChecked
                        ? 'bg-amber-500/10 border-amber-500 text-white font-medium'
                        : 'bg-slate-950 border-slate-800/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span>{feature}</span>
                    <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                      isChecked ? 'bg-amber-500 border-amber-500 text-slate-950 font-bold' : 'border-slate-700'
                    }`}>
                      {isChecked && <CheckCircle2 className="w-3 h-3" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 5: MEDIA */}
          <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider font-mono flex items-center gap-2">
              <UploadCloud className="w-4 h-4 text-purple-400" />
              <span>5. Upload Property Photos</span>
            </h2>

            <div className="border-2 border-dashed border-slate-800 hover:border-slate-700 rounded-2xl p-6 text-center space-y-2 bg-slate-950/50 transition-colors cursor-pointer relative">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <UploadCloud className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-xs font-semibold text-slate-300">Click or Drag & Drop photos here</p>
              <p className="text-[10px] text-slate-500">Supports PNG, JPG, WEBP up to 10MB each</p>
            </div>

            {imagePreviews.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="text-[10px] text-slate-400">
                  The first photo (<span className="text-amber-400 font-bold">Cover</span>) is what users see first. Use the arrows or click &ldquo;Cover&rdquo; to arrange.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {imagePreviews.map((img, idx) => (
                    <div
                      key={idx}
                      className={`relative rounded-xl overflow-hidden h-24 bg-slate-900 border group ${
                        idx === 0 ? 'border-amber-500 ring-1 ring-amber-500/40' : 'border-slate-800'
                      }`}
                    >
                      <img src={img} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />

                      {/* Position / Cover Badge */}
                      <span
                        className={`absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          idx === 0
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-950/80 text-slate-200'
                        }`}
                      >
                        {idx === 0 ? 'COVER' : `#${idx + 1}`}
                      </span>

                      {/* Remove button */}
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="absolute top-1 right-1 p-1 bg-slate-950/80 text-rose-400 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Remove photo"
                      >
                        <X className="w-3 h-3" />
                      </button>

                      {/* Reorder controls */}
                      <div className="absolute inset-x-0 bottom-0 p-1 bg-slate-950/85 flex items-center justify-between gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveImage(idx, idx - 1)}
                          className="px-1.5 py-0.5 text-[10px] font-bold text-slate-200 hover:text-amber-400 disabled:opacity-30"
                          title="Move left"
                        >
                          ◀
                        </button>
                        {idx !== 0 && (
                          <button
                            type="button"
                            onClick={() => handleSetAsCover(idx)}
                            className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 hover:bg-amber-500 hover:text-slate-950 text-[9px] font-bold"
                          >
                            Cover
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={idx === imagePreviews.length - 1}
                          onClick={() => handleMoveImage(idx, idx + 1)}
                          className="px-1.5 py-0.5 text-[10px] font-bold text-slate-200 hover:text-amber-400 disabled:opacity-30"
                          title="Move right"
                        >
                          ▶
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ACTIONS */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800/80">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => navigate('/agent/properties')}
              className="py-2.5 px-5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="py-2.5 px-6 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs shadow-lg shadow-amber-500/20 transition-all active:scale-[0.98] flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isSubmitting 
                  ? isEditMode ? 'Updating...' : 'Publishing...' 
                  : isEditMode ? 'Save Changes' : 'Publish Property Listing'}
              </span>
            </button>
          </div>

        </form>
      </main>
    </div>
  );
}
