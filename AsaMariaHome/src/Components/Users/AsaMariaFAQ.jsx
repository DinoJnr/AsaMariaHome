import React, { useState } from 'react';
import { ChevronDown, HelpCircle, Sparkles, MessageCircle } from 'lucide-react';

export function AsaMariaFAQ() {
  const [openIdx, setOpenIdx] = useState(0);

  const faqs = [
    { 
      q: "How does the AsaMaria Escrow protection system work?", 
      a: "When you make a payment for a house, land, short-let, or office space, your funds are securely held in the AsaMaria Vault. Money is only released to the owner or landlord after physical inspection and title verification are completed." 
    },
    { 
      q: "How long does a verified property transaction take?", 
      a: "On average, verified transactions complete within 7 to 14 days. For short-lets and studio bookings, confirmation and access code generation happen instantly." 
    },
    { 
      q: "What title documents do you verify before listing?", 
      a: "Our legal legal team verifies Certificate of Occupancy (C of O), Governor's Consent, Gazette, Registered Survey, and Deed of Assignment prior to approving any listing." 
    },
    { 
      q: "Can I inspect a property before releasing escrow funds?", 
      a: "Yes! Physical or live virtual tours are mandatory before any escrow funds are authorized for release. If the property doesn't match the listing specifications, you receive a full refund." 
    },
    { 
      q: "Are there mortgage or structured installment options available?", 
      a: "Yes, selected developer listings offer flexible payment terms spanning 6 to 24 months, subject to credit evaluation and escrow setup." 
    },
  ];

  return (
    <section className="my-16 space-y-8 max-w-4xl mx-auto px-4">
      {/* HEADER SECTION */}
      <div className="text-center space-y-2 max-w-lg mx-auto">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-mono font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          Got Questions?
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Frequently Asked Questions
        </h2>
        <p className="text-slate-500 text-xs sm:text-sm">
          Everything you need to know about our escrow-protected property marketplace.
        </p>
      </div>

      {/* ACCORDION CONTAINER */}
      <div className="space-y-3">
        {faqs.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div 
              key={idx} 
              className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                isOpen 
                  ? 'border-brand-500 bg-white shadow-md shadow-brand-500/5 ring-1 ring-brand-500/20' 
                  : 'border-slate-200/80 bg-white hover:border-slate-300'
              }`}
            >
              <button 
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 font-bold text-xs sm:text-sm text-slate-900 transition-colors"
              >
                <span className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-lg text-[10px] font-mono font-black flex items-center justify-center shrink-0 transition-colors ${
                    isOpen ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>
                    0{idx + 1}
                  </span>
                  <span className={isOpen ? 'text-brand-600 font-extrabold' : 'text-slate-800'}>
                    {faq.q}
                  </span>
                </span>
                
                <div className={`p-1.5 rounded-full transition-all duration-300 ${
                  isOpen ? 'bg-brand-50 text-brand-600 rotate-180' : 'bg-slate-100 text-slate-500'
                }`}>
                  <ChevronDown className="w-4 h-4" />
                </div>
              </button>

              {/* COLLAPSIBLE ANSWER AREA */}
              <div 
                className={`transition-all duration-300 ease-in-out ${
                  isOpen ? 'max-h-48 opacity-100' : 'max-h-0 opacity-0 pointer-events-none'
                }`}
              >
                <div className="p-4 sm:p-5 pt-0 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100/80 bg-slate-50/50">
                  {faq.a}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* MORE QUESTIONS CTA BAR */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-brand-500/20 text-brand-400">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold">Still have unanswered questions?</h4>
            <p className="text-[11px] text-slate-400">Our support and legal advisors are available 24/7 to assist you.</p>
          </div>
        </div>

        <button className="w-full sm:w-auto px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shrink-0">
          <MessageCircle className="w-3.5 h-3.5" />
          <span>Talk to an Advisor</span>
        </button>
      </div>

    </section>
  );
}