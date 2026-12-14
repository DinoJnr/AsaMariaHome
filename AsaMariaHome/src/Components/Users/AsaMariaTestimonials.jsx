import React, { useState, useEffect } from 'react';
import { Star, Quote, ChevronLeft, ChevronRight, ShieldCheck, Sparkles } from 'lucide-react';

export function AsaMariaTestimonials() {
  const reviews = [
    {
      quote: "Securing our luxury short-let pass in Ikoyi was completely effortless. The Escrow holding system guaranteed our refund protection, giving us 100% peace of mind.",
      name: "Jenny Wilson",
      role: "Short-Let Visitor",
      location: "Lagos State",
      rating: 5,
      avatarBg: "bg-brand-600",
    },
    {
      quote: "We acquired our corporate office space in Maitama within 5 days. Transparent legal documentation, certified agents, and fast escrow verification throughout.",
      name: "Esther Howard",
      role: "Managing Director",
      location: "Abuja (FCT)",
      rating: 5,
      avatarBg: "bg-emerald-600",
    },
    {
      quote: "Buying 1,000sqm of land in Lekki Phase 1 felt risky until AsaMaria verified the C of O title document and held our payment until registration was finalized.",
      name: "Dr. Babatunde Lawal",
      role: "Property Investor",
      location: "Lagos State",
      rating: 5,
      avatarBg: "bg-blue-600",
    },
    {
      quote: "Renting a 4-bedroom duplex in Port Harcourt was seamless. The virtual tour was accurate, and funds were only released after key handover.",
      name: "Chidinma Nwosu",
      role: "Residential Tenant",
      location: "Port Harcourt",
      rating: 5,
      avatarBg: "bg-amber-600",
    }
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Auto-slide carousel every 5 seconds
  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % reviews.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [isPaused, reviews.length]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? reviews.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % reviews.length);
  };

  return (
    <section 
      className="space-y-8 my-16 max-w-5xl mx-auto px-4"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* HEADER SECTION */}
      <div className="text-center max-w-lg mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-mono font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          Client Feedback
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Trusted by Buyers, Tenants & Businesses
        </h2>
        <p className="text-slate-500 text-xs sm:text-sm">
          See how our verified listings and escrow protections deliver stress-free transactions.
        </p>
      </div>

      {/* CAROUSEL WRAPPER */}
      <div className="relative">
        <div className="overflow-hidden rounded-3xl bg-white border border-slate-200 shadow-xl shadow-slate-100 p-6 sm:p-10 transition-all duration-300">
          
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 min-h-[220px]">
            
            {/* LEFT: REVIEW CONTENT */}
            <div className="space-y-5 flex-1">
              {/* STAR RATING */}
              <div className="flex items-center gap-1 text-amber-400">
                {[...Array(reviews[currentIndex].rating)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                ))}
                <span className="text-xs font-bold text-slate-400 ml-2">5.0 Verified Review</span>
              </div>

              {/* QUOTE TEXT */}
              <blockquote className="text-sm sm:text-base text-slate-800 font-medium leading-relaxed italic">
                "{reviews[currentIndex].quote}"
              </blockquote>

              {/* USER PROFILE */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-full ${reviews[currentIndex].avatarBg} text-white font-black flex items-center justify-center text-sm shadow-md`}>
                    {reviews[currentIndex].name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900">{reviews[currentIndex].name}</h4>
                    <p className="text-[10px] sm:text-xs text-slate-400 font-mono">
                      {reviews[currentIndex].role} • {reviews[currentIndex].location}
                    </p>
                  </div>
                </div>

                <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" /> Escrow Verified
                </span>
              </div>
            </div>

            {/* BACKGROUND QUOTE ICON */}
            <Quote className="w-20 h-20 text-slate-100 absolute bottom-2 right-2 -z-0 pointer-events-none hidden sm:block" />
          </div>

        </div>

        {/* CAROUSEL NAVIGATION CONTROLS */}
        <div className="flex items-center justify-between pt-4">
          
          {/* DOT INDICATORS */}
          <div className="flex items-center gap-2">
            {reviews.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  currentIndex === idx ? 'w-8 bg-brand-600' : 'w-2.5 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>

          {/* PREV / NEXT BUTTONS */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              aria-label="Previous testimonial"
              className="p-2.5 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-brand-600 hover:text-white hover:border-brand-600 transition-all shadow-sm"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNext}
              aria-label="Next testimonial"
              className="p-2.5 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-brand-600 hover:text-white hover:border-brand-600 transition-all shadow-sm"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>
    </section>
  );
}