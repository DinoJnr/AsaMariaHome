import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
  MapPin, 
  Heart, 
  Share2, 
  Calendar, 
  CheckCircle2, 
  FileCheck, 
  Bed, 
  Bath, 
  Square, 
  Car, 
  Zap, 
  ChevronLeft, 
  Loader2,
  AlertCircle,
  Tag,
  Layers,
  Percent,
  Star,
  Send,
  X,
  BadgeCheck,
  Lock,
  Wallet
} from 'lucide-react';

import { AsaMariaFooter } from '../Users/AsaMariaFooter';
import { getPublicPropertiesApi } from '../../api/users/publicProperties.api';
import { requestInspectionsApi, requestInspectionApi } from '../../api/users/Inspections.api';
import TransactionPinModal from '../TransactiionModal/TransactionPinModal';
import { getEscrowQuoteApi, initiateEscrowApi } from '../../api/users/escrow.api';

// Adjust to your real routes
const LOGIN_ROUTE = '/login';
const WALLET_ROUTE = '/wallet';
const ACTIVITY_ROUTE = '/activities';
const CAUTION_RATE = 9; // display only; the server calculates the real amount

export function AsaMariaPropertyDetailPage() {
  const { category = 'properties', id } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedImage, setSelectedImage] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  // Inspection request
  const [inspectionOpen, setInspectionOpen] = useState(false);
  const [inspectionNote, setInspectionNote] = useState('');
  const [inspectionStatus, setInspectionStatus] = useState('idle');
  const [inspectionError, setInspectionError] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Escrow payment
  const [escrowOpen, setEscrowOpen] = useState(false);

  useEffect(() => {
    const fetchPropertyDetail = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await getPublicPropertiesApi({ id, category });
        const dataList = response.data || response || [];
        
        const match = Array.isArray(dataList) 
          ? dataList.find((p) => (p._id || p.id) === id)
          : dataList;

        if (!match) {
          setError('Property listing not found.');
        } else {
          setProperty(match);
        }
      } catch (err) {
        console.error('Error fetching property details:', err);
        setError('Failed to load property details. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchPropertyDetail();
    }
  }, [category, id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-slate-600 font-semibold text-sm">
          <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
          <span>Loading property details...</span>
        </div>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center space-y-4 max-w-md">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">{error || 'Property Not Found'}</h2>
          <button
            onClick={() => navigate(-1)}
            className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 transition-colors cursor-pointer"
          >
            Go Back to Listings
          </button>
        </div>
      </div>
    );
  }

  const images = property.images && property.images.length > 0 
    ? property.images 
    : [property.image || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80'];

  const formattedPrice = property.formattedPrice || (property.price ? `₦${Number(property.price).toLocaleString()}` : 'Contact for Price');
  const locationText = property.location || `${property.city || ''}, ${property.state || ''}`.trim() || 'Nigeria';
  const amenitiesList = property.amenities || property.features || [];
  
  const dealType = property.listingType || "Sale";
  const isRent = dealType.toLowerCase() === 'rent';
  const categoryName = property.category || category;

  const agent = property.agent && typeof property.agent === 'object' ? property.agent : null;
  const agentName = agent?.name || 'AsaMaria Verified Agent';
  const agentInitials = agentName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
  const agentRating = Number(agent?.rating || 0);
  const agentReviewCount = Number(agent?.reviewCount || 0);
  const hasRating = agentReviewCount > 0 && agentRating > 0;

  const handleInspectionSubmit = async (e) => {
    e.preventDefault();
    if (inspectionStatus === 'sending') return;
    try {
      setInspectionStatus('sending');
      setInspectionError('');
      
      // Calls /inspection/inspections/request
      await requestInspectionsApi({
        propertyId: property._id || property.id,
        agentId: agent?._id || (typeof property.agent === 'string' ? property.agent : undefined),
        inquiryType: 'Physical Inspection',
        message: inspectionNote.trim(),
      });
      setInspectionStatus('sent');
      setInspectionNote('');
    } catch (err) {
      console.error('Inspection request failed:', err);
      setInspectionError(err?.response?.data?.message || err?.message || 'Could not send request. Please try again.');
      setInspectionStatus('error');
    }
  };

  // Fee Calculations
  const agencyRate = property.agencyFeePercentage ?? property.commissionRate ?? 9;
  const propertyPrice = Number(property.price || 0);
  const agencyFeeAmount = (propertyPrice * agencyRate) / 100;
  const isRental = isRent || dealType.toLowerCase() === 'shortlet';
  const cautionFeeAmount = isRental ? (propertyPrice * CAUTION_RATE) / 100 : 0;
  const totalPayableAmount = propertyPrice + agencyFeeAmount + cautionFeeAmount;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800">
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 min-w-0 max-w-7xl mx-auto w-full">
        
        {/* BREADCRUMB */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-brand-600 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Marketplace</span>
          </button>

          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsFavorite(!isFavorite)}
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-rose-500 transition-colors cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-rose-500 text-rose-500' : ''}`} />
            </button>
            <button className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-brand-600 transition-colors cursor-pointer">
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* HEADER BADGES */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-3 py-1 rounded-full text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-1 shadow-xs ${
              isRent ? 'bg-amber-600' : 'bg-emerald-600'
            }`}>
              <Tag className="w-3.5 h-3.5" />
              {isRent ? 'For Rent' : 'For Sale'}
            </span>

            <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-mono font-bold uppercase flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              {categoryName}
            </span>

            {(property.escrowProtected ?? true) && (
              <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> 100% Escrow Protected
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {property.title}
          </h1>
          
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <MapPin className="w-4 h-4 text-brand-600 shrink-0" />
            <span>{locationText}</span>
          </div>
        </div>

        {/* GALLERY */}
        <div className="space-y-3">
          <div className="relative w-full h-[400px] sm:h-[550px] lg:h-[620px] rounded-3xl overflow-hidden bg-slate-950 shadow-lg flex items-center justify-center">
            <img
              src={images[selectedImage]}
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-25 blur-xl scale-110"
            />
            <img
              src={images[selectedImage]}
              alt={property.title}
              className="relative max-h-full max-w-full object-contain z-10"
            />
          </div>
          
          {images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-thin">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`relative shrink-0 w-24 h-20 sm:w-28 sm:h-24 rounded-2xl overflow-hidden border-2 bg-slate-900 transition-all cursor-pointer ${
                    selectedImage === idx ? 'border-brand-600 ring-2 ring-brand-600/30' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* DETAILS & ACTIONS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-4">
          
          {/* LEFT COLUMNS */}
          <div className="lg:col-span-2 space-y-8">
            <div className="flex border-b border-slate-200 gap-6 text-xs font-bold">
              <button
                onClick={() => setActiveTab('overview')}
                className={`pb-3 border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'overview' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Overview & Specs
              </button>
              <button
                onClick={() => setActiveTab('escrow')}
                className={`pb-3 border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'escrow' ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Escrow Guarantee Terms
              </button>
            </div>

            {activeTab === 'overview' ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {property.bedrooms !== undefined && <SpecCard icon={Bed} label="Bedrooms" value={`${property.bedrooms} Beds`} />}
                  {property.bathrooms !== undefined && <SpecCard icon={Bath} label="Bathrooms" value={`${property.bathrooms} Baths`} />}
                  {property.furnishing && <SpecCard icon={Zap} label="Furnishing" value={property.furnishing} />}
                  {property.spaceSqFt && <SpecCard icon={Square} label="Space" value={`${property.spaceSqFt} Sqm`} />}
                  {property.parkingSpaces && <SpecCard icon={Car} label="Parking" value={`${property.parkingSpaces} Cars`} />}
                  {property.titleDocument && <SpecCard icon={FileCheck} label="Document" value={property.titleDocument} />}
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-200 space-y-4">
                  {property.description && (
                    <div className="space-y-2 border-b border-slate-100 pb-4">
                      <h3 className="text-sm font-bold text-slate-900">Description</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{property.description}</p>
                    </div>
                  )}

                  <h3 className="text-sm font-bold text-slate-900">Features & Amenities</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {amenitiesList.map((item, i) => (
                      <div key={i} className="flex items-center gap-2.5 text-xs font-semibold text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-white p-6 rounded-3xl border border-slate-200 space-y-4">
                <div className="flex items-center gap-2 text-emerald-600 font-extrabold text-base">
                  <ShieldCheck className="w-6 h-6" />
                  <span>How AsaMaria Escrow Protects You</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  When you make a payment for this property, funds are held securely in the AsaMaria Vault. 
                  Money is ONLY released to the seller/landlord after physical inspection and document verification.
                </p>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-4">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xl space-y-6 sticky top-6">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block">
                  {isRent ? 'Rental Asking Price' : 'Outright Price'}
                </span>
                <div className="text-2xl font-black text-brand-600">
                  {formattedPrice}
                  <span className="text-xs font-normal text-slate-500 ml-1">
                    {isRent ? '/yr' : ''}
                  </span>
                </div>
              </div>

              {/* LISTED BY */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block">Listed By</span>
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12 shrink-0 rounded-full overflow-hidden bg-brand-600 text-white font-black text-sm flex items-center justify-center ring-2 ring-white shadow">
                    <span>{agentInitials || 'AM'}</span>
                    {agent?.avatar && !avatarFailed && (
                      <img
                        src={agent.avatar}
                        alt={agentName}
                        onError={() => setAvatarFailed(true)}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-900 truncate flex items-center gap-1">
                      {agentName}
                      <BadgeCheck className="w-4 h-4 text-brand-600 shrink-0" />
                    </p>
                    {hasRating ? (
                      <p className="text-xs font-semibold text-slate-600 flex items-center gap-1 mt-0.5">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="font-mono font-bold text-slate-800">{agentRating.toFixed(1)}</span>
                        <span className="text-slate-400">({agentReviewCount} {agentReviewCount === 1 ? 'review' : 'reviews'})</span>
                      </p>
                    ) : (
                      <p className="text-[11px] font-semibold text-slate-400 mt-0.5">New on AsaMaria</p>
                    )}
                  </div>
                </div>
                <p className="flex items-start gap-1.5 text-[11px] text-slate-500 leading-snug">
                  <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                  <span>Contact details stay private. All communication and payment go through AsaMaria for your protection.</span>
                </p>
              </div>

              {/* AGENCY FEE & ESCROW BREAKDOWN */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-2.5 font-mono text-xs shadow-inner">
                <div className="flex items-center justify-between text-slate-300">
                  <span>Asking Price:</span>
                  <span className="font-bold text-white">₦{propertyPrice.toLocaleString()}</span>
                </div>

                <div className="flex items-center justify-between text-amber-400">
                  <span className="flex items-center gap-1">
                    <Percent className="w-3.5 h-3.5" /> Agency Fee ({agencyRate}%):
                  </span>
                  <span className="font-bold">₦{agencyFeeAmount.toLocaleString()}</span>
                </div>

                {isRental && (
                  <div className="flex items-center justify-between text-sky-300">
                    <span className="flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Caution Fee ({CAUTION_RATE}%):
                    </span>
                    <span className="font-bold">₦{cautionFeeAmount.toLocaleString()}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-emerald-400 font-extrabold text-xs pt-2.5 border-t border-slate-800">
                  <span>Total Escrow Payment:</span>
                  <span className="text-sm">₦{totalPayableAmount.toLocaleString()}</span>
                </div>

                <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-sans pt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>100% Escrow Protected in AsaMaria Vault</span>
                </div>
              </div>

              {/* PAYMENT ACTION BUTTON */}
              <div className="space-y-2.5 pt-2">
                <button
                  onClick={() => setEscrowOpen(true)}
                  className="w-full py-3.5 px-4 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  <span>Initiate Escrow Payment</span>
                </button>

                {inspectionStatus === 'sent' ? (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-1">
                    <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
                    <p className="text-xs font-extrabold text-emerald-800">Inspection request sent</p>
                    <p className="text-[11px] text-emerald-700">The agent will respond through AsaMaria shortly.</p>
                  </div>
                ) : !inspectionOpen ? (
                  <button
                    onClick={() => setInspectionOpen(true)}
                    className="w-full py-3.5 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-slate-500" />
                    <span>Schedule Inspection</span>
                  </button>
                ) : (
                  <form onSubmit={handleInspectionSubmit} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-brand-600" /> Request Inspection
                      </p>
                      <button
                        type="button"
                        onClick={() => { setInspectionOpen(false); setInspectionStatus('idle'); setInspectionError(''); }}
                        className="p-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-500 transition-colors cursor-pointer"
                        aria-label="Close"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="inspection-note" className="text-[10px] font-mono font-bold uppercase text-slate-400 flex items-center justify-between">
                        <span>Message (optional)</span>
                        <span className="font-normal normal-case">{inspectionNote.length}/500</span>
                      </label>
                      <textarea
                        id="inspection-note"
                        rows="3"
                        maxLength={500}
                        value={inspectionNote}
                        onChange={(e) => setInspectionNote(e.target.value)}
                        placeholder="Preferred day or time, questions about the property, or anything you'd like the agent to know..."
                        className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 resize-none"
                      />
                    </div>

                    {inspectionStatus === 'error' && (
                      <p className="flex items-start gap-1.5 text-[11px] font-semibold text-rose-600">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{inspectionError}</span>
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={inspectionStatus === 'sending'}
                      className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {inspectionStatus === 'sending' ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /><span>Sending...</span></>
                      ) : (
                        <><Send className="w-4 h-4" /><span>Send Inspection Request</span></>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>

        </div>

      </main>

      {escrowOpen && (
        <EscrowPaymentModal
          propertyId={property._id || property.id}
          onClose={() => setEscrowOpen(false)}
        />
      )}

      <AsaMariaFooter />
    </div>
  );
}

function SpecCard({ icon: Icon, label, value }) {
  return (
    <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-center gap-3">
      <div className="p-2.5 rounded-xl bg-slate-100 text-brand-600">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase block">{label}</span>
        <span className="text-xs font-black text-slate-800">{value}</span>
      </div>
    </div>
  );
}

const naira = (n) => `₦${Number(n || 0).toLocaleString()}`;

function EscrowPaymentModal({ propertyId, onClose }) {
  const navigate = useNavigate();
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [needsLogin, setNeedsLogin] = useState(false);
  const [pinRequest, setPinRequest] = useState(null);
  const [paid, setPaid] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getEscrowQuoteApi(propertyId);
        if (active) setQuote(res.data);
      } catch (err) {
        if (!active) return;
        if (err?.response?.status === 401) setNeedsLogin(true);
        else setError(err?.response?.data?.message || 'Could not load payment details.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [propertyId]);

  const payWithPin = async (pin) => {
    if (paying) return;
    try {
      setPaying(true);
      setError('');
      const res = await initiateEscrowApi(propertyId, pin);
      setPaid(res.data);
    } catch (err) {
      if (err?.response?.status === 401) setNeedsLogin(true);
      else throw err; // the PIN box shows the reason
    } finally {
      setPaying(false);
    }
  };

  const handlePay = () =>
    setPinRequest({
      title: 'Confirm property payment',
      details: [{ label: 'Total', value: `₦${Number(quote?.total || 0).toLocaleString()}` }],
      onConfirm: payWithPin,
    });

  const balanceAfter = quote ? quote.walletBalance - quote.total : 0;

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative space-y-5">
        {!paying && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {paid ? (
          <div className="text-center space-y-4 py-2">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black text-slate-900">Payment Secured in Escrow</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {paid.activity.assignmentStatus === 'Pending'
                  ? 'Next, AsaMaria assigns your lawyer. You can pay the legal fee from your Activity Ledger once it is set.'
                  : 'Open your Activity Ledger to request a lawyer for the next steps.'}
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs flex justify-between">
              <span className="text-slate-500">Wallet balance now</span>
              <span className="font-mono font-bold text-slate-900">{naira(paid.walletBalance)}</span>
            </div>
            <button
              onClick={() => navigate(ACTIVITY_ROUTE)}
              className="w-full py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold transition-all cursor-pointer"
            >
              Go to Activity Ledger
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold text-slate-900">Confirm Escrow Payment</h3>
                {quote && <p className="text-xs text-slate-500 truncate">{quote.title}</p>}
              </div>
            </div>

            {loading && (
              <div className="flex items-center justify-center gap-2 py-8 text-xs font-semibold text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-brand-600" /> Preparing your quote...
              </div>
            )}

            {needsLogin && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-3">
                <p className="text-xs font-semibold text-amber-800">Please log in to pay from your wallet.</p>
                <button
                  onClick={() => navigate(LOGIN_ROUTE)}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  Log In
                </button>
              </div>
            )}

            {quote && !needsLogin && (
              <>
                <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-2 font-mono text-xs">
                  <div className="flex justify-between text-slate-300">
                    <span>{quote.isRental ? 'Rent' : 'Property Price'}</span>
                    <span className="font-bold text-white">{naira(quote.propertyPrice)}</span>
                  </div>
                  <div className="flex justify-between text-amber-400">
                    <span>Agency Fee ({quote.agencyRate}%)</span>
                    <span className="font-bold">{naira(quote.agencyFee)}</span>
                  </div>
                  {quote.isRental && (
                    <div className="flex justify-between text-sky-300">
                      <span>Caution Fee ({quote.cautionRate}%, refundable)</span>
                      <span className="font-bold">{naira(quote.cautionFee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-emerald-400 font-extrabold text-sm pt-2 border-t border-slate-700">
                    <span>Total</span>
                    <span>{naira(quote.total)}</span>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5"><Wallet className="w-3.5 h-3.5" /> Wallet balance</span>
                    <span className="font-mono font-bold text-slate-900">{naira(quote.walletBalance)}</span>
                  </div>
                  {quote.canAfford && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Balance after payment</span>
                      <span className="font-mono font-bold text-slate-900">{naira(balanceAfter)}</span>
                    </div>
                  )}
                </div>

                {quote.isRental && (
                  <p className="text-[11px] text-slate-500 leading-snug">
                    The caution fee is locked in escrow and refunded after inspection. After payment, AsaMaria assigns a lawyer to handle your tenancy paperwork.
                  </p>
                )}

                {!quote.canAfford && (
                  <p className="flex items-start gap-1.5 text-[11px] font-semibold text-rose-600">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>Your wallet is short by {naira(quote.total - quote.walletBalance)}.</span>
                  </p>
                )}
              </>
            )}

            {error && (
              <p className="flex items-start gap-1.5 text-[11px] font-semibold text-rose-600">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </p>
            )}

            {quote && !needsLogin && (
              quote.canAfford ? (
                <button
                  onClick={handlePay}
                  disabled={paying}
                  className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 disabled:cursor-not-allowed text-slate-950 text-sm font-black shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {paying ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /><span>Processing...</span></>
                  ) : (
                    <><ShieldCheck className="w-4 h-4" /><span>Pay {naira(quote.total)} from Wallet</span></>
                  )}
                </button>
              ) : (
                <button
                  onClick={() => navigate(WALLET_ROUTE)}
                  className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Wallet className="w-4 h-4" /> Top Up Wallet
                </button>
              )
            )}
          </>
        )}
      </div>
      <TransactionPinModal open={!!pinRequest} onClose={() => setPinRequest(null)} {...pinRequest} />
    </div>
  );
}
