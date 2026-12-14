import React from 'react';
import { Link } from 'react-router-dom';
import { AsaMariaLogo } from '../logo/AsaMariaLogo';
import { Send, Phone, Mail, MapPin } from 'lucide-react';

export function AsaMariaFooter() {
  return (
    <footer className="bg-slate-900 text-slate-400 pt-12 pb-6 px-6 rounded-t-3xl mt-20">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-800 text-xs">
        {/* BRAND & INTRO */}
        <div className="space-y-4">
          <AsaMariaLogo size="small" />
          <p className="text-slate-400 leading-relaxed">
            AsaMaria Homes & Lifestyle delivers seamless real estate transactions, verified short-lets, escrow guarantees, and property developments.
          </p>
        </div>

        {/* QUICK NAVIGATION */}
        <div className="space-y-3">
          <h4 className="font-bold text-white text-sm uppercase tracking-wider">Company</h4>
          <ul className="space-y-2">
            <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
            <li><Link to="/properties" className="hover:text-white transition-colors">Our Properties</Link></li>
            <li><Link to="/blog" className="hover:text-white transition-colors">Blogs & News</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">Contact Support</Link></li>
          </ul>
        </div>

        {/* CONTACT INFO */}
        <div className="space-y-3">
          <h4 className="font-bold text-white text-sm uppercase tracking-wider">Contact</h4>
          <ul className="space-y-2">
            <li className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-brand-400" /> +234 800 000 0000</li>
            <li className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-brand-400" /> support@asamaria.com</li>
            <li className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-brand-400" /> Victoria Island, Lagos</li>
          </ul>
        </div>

        {/* NEWSLETTER */}
        <div className="space-y-3">
          <h4 className="font-bold text-white text-sm uppercase tracking-wider">Get Latest Information</h4>
          <p className="text-slate-400">Subscribe for market updates and newly added luxury property listings.</p>
          <div className="flex items-center bg-slate-800 rounded-xl p-1 border border-slate-700">
            <input type="email" placeholder="Email Address..." className="w-full bg-transparent px-3 text-xs text-white outline-none" />
            <button className="bg-brand-600 text-white p-2 rounded-lg hover:bg-brand-500 transition-colors">
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* COPYRIGHT & LEGAL */}
      <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-4">
        <p>© 2026 AsaMaria Homes & Lifestyle. All rights reserved.</p>
        <div className="flex gap-4">
          <Link to="/terms" className="hover:underline">User Terms & Conditions</Link>
          <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
        </div>
      </div>
    </footer>
  );
}