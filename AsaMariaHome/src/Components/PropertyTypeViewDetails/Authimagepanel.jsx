import React, { useState } from 'react';

/**
 * Photos + copy for each portal.
 * Swap these for your own listings / project photos (ideally Lagos, Abuja, PH properties).
 * Tip: put files in /public/images/auth/ and use '/images/auth/buyer.jpg' etc.
 */
export const AUTH_IMAGES = {
  USER: {
    src: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2000&q=80',
    headline: 'Buy, rent or sell with people who know the street.',
    body: 'Browse verified homes, book inspections and close with escrow protection.',
  },
  AGENT: {
    src: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=2000&q=80',
    headline: 'List, build and manage from one dashboard.',
    body: 'Publish properties, track enquiries and oversee construction and tenants.',
  },
};

const SERVICES = ['Buy', 'Rent', 'Sell', 'Build', 'Manage'];

/**
 * Full-screen background. Sits fixed behind the page so the form card
 * scrolls over it. Render it as the first child of the page wrapper.
 */
export function AuthImagePanel({ role = 'USER' }) {
  const [failed, setFailed] = useState({});

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden bg-gradient-to-br from-slate-800 to-slate-950"
    >
      {/* Both photos stay mounted so switching portals crossfades with no flash */}
      {Object.entries(AUTH_IMAGES).map(([key, item]) =>
        failed[key] ? null : (
          <img
            key={key}
            src={item.src}
            alt=""
            onError={() => setFailed((f) => ({ ...f, [key]: true }))}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${
              role === key ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )
      )}

      {/* Tint: even on mobile, heavier on the left on desktop so the caption reads */}
      <div className="absolute inset-0 bg-slate-950/50 lg:bg-gradient-to-r lg:from-slate-950/75 lg:via-slate-950/25 lg:to-slate-950/40" />

      {/* Caption: desktop only, the card covers most of the screen on mobile */}
      <div className="hidden lg:block absolute bottom-0 left-0 p-12 xl:p-16 max-w-xl">
        <h2
          key={role}
          className="text-white font-bold tracking-tight leading-tight text-4xl"
        >
          {AUTH_IMAGES[role].headline}
        </h2>
        <p className="mt-3 text-slate-200 text-base leading-relaxed max-w-md">
          {AUTH_IMAGES[role].body}
        </p>
        <ul className="flex flex-wrap gap-2 mt-6">
          {SERVICES.map((s) => (
            <li
              key={s}
              className="px-3 py-1 rounded-full text-xs font-medium text-white bg-black/25 backdrop-blur-sm border border-white/25"
            >
              {s}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}