import React, { useState } from 'react';
import { Send, ShieldCheck, Mail, Phone, MapPin, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { SiteImage } from '../PropertyTypeViewDetails/SiteImage';
import { SITE_IMAGES } from '../PropertyTypeViewDetails/siteImages';
import { createContactInquiryApi } from '../../api/users/contactinquiry.api';

export function AsaMariaContactInquiry() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    propertyType: '',
    budget: '',
    location: '',
    message: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      setStatusMsg(null);

      const res = await createContactInquiryApi({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        propertyType: formData.propertyType || 'General Inquiry',
        budget: formData.budget || 'N/A',
        location: formData.location || 'N/A',
        message: formData.message,
      });

      setStatusMsg({
        type: 'success',
        text: `Inquiry (${res?.inquiry?.inquiryId || 'Submitted'}) received! An AsaMaria specialist will reach out shortly.`,
      });

      setFormData({
        name: '',
        email: '',
        phone: '',
        propertyType: '',
        budget: '',
        location: '',
        message: '',
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to submit inquiry. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="relative overflow-hidden bg-slate-900 border border-slate-800 text-white rounded-3xl p-6 sm:p-10 lg:p-12 my-12 shadow-2xl">
      {/* Background Accent Gradients */}
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-brand-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* LEFT COLUMN: BRANDING & CONTACT INFO */}
        <div className="lg:col-span-5 space-y-6">
          <div className="relative h-44 sm:h-56 rounded-2xl overflow-hidden border border-slate-700/60 bg-gradient-to-br from-slate-800 to-slate-950">
            <SiteImage src={SITE_IMAGES.contact} />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
            <div className="absolute bottom-3 left-4 flex items-center gap-1.5 text-xs font-semibold text-white">
              <MapPin className="w-3.5 h-3.5 text-brand-400" />
              <span>Serving Lagos, Abuja, Port Harcourt and Ibadan</span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-mono font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Get In Touch
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              Let's find your perfect space.
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
              Have questions about an escrow transaction or need help locating premium real estate? Fill out the form and our team will get back to you in under 2 hours.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-800/40 border border-slate-800">
              <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-400">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Direct Email</span>
                <span className="text-xs font-bold text-slate-200">support@asamaria.com</span>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-800/40 border border-slate-800">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Hotline</span>
                <span className="text-xs font-bold text-slate-200">+234 800 ASA MARIA</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/20 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <p className="text-[11px] text-emerald-200/80 leading-snug">
              All properties & inquiries are protected under AsaMaria Escrow & Legal Assurance.
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: INQUIRY FORM */}
        <div className="lg:col-span-7 bg-slate-800/50 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-slate-700/60 shadow-xl">
          {statusMsg && (
            <div
              className={`mb-5 p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2.5 ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              {statusMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Name */}
            <div className="space-y-1 sm:col-span-1">
              <label className="text-[11px] font-bold text-slate-300">Your Name *</label>
              <input
                type="text"
                required
                placeholder="John Doe"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all"
              />
            </div>

            {/* Email */}
            <div className="space-y-1 sm:col-span-1">
              <label className="text-[11px] font-bold text-slate-300">Email Address *</label>
              <input
                type="email"
                required
                placeholder="john@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all"
              />
            </div>

            {/* Phone Number */}
            <div className="space-y-1 sm:col-span-1">
              <label className="text-[11px] font-bold text-slate-300">Phone Number</label>
              <input
                type="tel"
                placeholder="+234 800 000 0000"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all"
              />
            </div>

            {/* Property Type */}
            <div className="space-y-1 sm:col-span-1">
              <label className="text-[11px] font-bold text-slate-300">Property Type</label>
              <select
                value={formData.propertyType}
                onChange={(e) => setFormData({ ...formData, propertyType: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all"
              >
                <option value="" className="bg-slate-900 text-slate-400">Select Category</option>
                <option value="Buy House / Land" className="bg-slate-900">Buy House / Land</option>
                <option value="House Rental" className="bg-slate-900">House Rental</option>
                <option value="Short-Let Apartment" className="bg-slate-900">Short-Let Apartment</option>
                <option value="Office & Commercial" className="bg-slate-900">Office & Commercial</option>
                <option value="Studio & Event Space" className="bg-slate-900">Studio & Event Space</option>
              </select>
            </div>

            {/* Budget Range */}
            <div className="space-y-1 sm:col-span-1">
              <label className="text-[11px] font-bold text-slate-300">Budget Range</label>
              <select
                value={formData.budget}
                onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all"
              >
                <option value="" className="bg-slate-900 text-slate-400">Select Budget</option>
                <option value="Under ₦5M" className="bg-slate-900">Under ₦5M</option>
                <option value="₦5M - ₦20M" className="bg-slate-900">₦5M - ₦20M</option>
                <option value="₦20M - ₦100M" className="bg-slate-900">₦20M - ₦100M</option>
                <option value="₦100M+" className="bg-slate-900">₦100M+</option>
              </select>
            </div>

            {/* Location Preference */}
            <div className="space-y-1 sm:col-span-1">
              <label className="text-[11px] font-bold text-slate-300">Preferred Location</label>
              <select
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all"
              >
                <option value="" className="bg-slate-900 text-slate-400">Select State / City</option>
                <option value="Lagos State" className="bg-slate-900">Lagos State</option>
                <option value="Abuja (FCT)" className="bg-slate-900">Abuja (FCT)</option>
                <option value="Port Harcourt" className="bg-slate-900">Port Harcourt</option>
                <option value="Ibadan" className="bg-slate-900">Ibadan</option>
              </select>
            </div>

            {/* Message Area */}
            <div className="space-y-1 sm:col-span-2">
              <label className="text-[11px] font-bold text-slate-300">Message / Property Requirements *</label>
              <textarea
                rows={3}
                required
                placeholder="Describe what you are looking for (e.g., 4-bedroom duplex in Lekki Phase 1 with pool)..."
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all resize-none"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="sm:col-span-2 mt-2 py-3.5 px-6 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-brand-600/30 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? 'Submitting Inquiry...' : 'Submit Property Inquiry'}</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}