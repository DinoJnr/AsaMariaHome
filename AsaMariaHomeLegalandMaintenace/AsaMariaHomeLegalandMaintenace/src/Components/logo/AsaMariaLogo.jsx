import React from 'react';
import { Link } from 'react-router-dom';

export function AsaMariaLogo({ isCollapsed = false, size = 'default' }) {
  const isSmall = size === 'small';

  return (
    <Link to="/" className="flex items-center gap-3 group select-none overflow-hidden">
      {/* Architectural SVG Emblem */}
      <div 
        className={`relative ${
          isSmall ? 'w-9 h-9' : 'w-10 h-10'
        } rounded-xl bg-gradient-to-br from-surface-900 via-surface-800 to-brand-900 border border-surface-800/80 flex items-center justify-center shrink-0 shadow-lg shadow-surface-900/10 group-hover:shadow-brand-600/20 group-hover:scale-[1.02] transition-all duration-300`}
      >
        <div className="absolute inset-0 rounded-xl bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-brand-500/20 via-transparent to-transparent opacity-80" />
        
        <svg 
          viewBox="0 0 32 32" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
          className={`${isSmall ? 'w-5 h-5' : 'w-6 h-6'} text-white transition-transform group-hover:scale-105`}
        >
          {/* Main Frame Arch */}
          <path 
            d="M16 4L26 25H21.5L16 13.5L10.5 25H6L16 4Z" 
            fill="currentColor" 
          />
          {/* Royal Blue Accent Beam */}
          <path 
            d="M11.5 20.5H20.5V23.5H11.5V20.5Z" 
            className="fill-brand-500 transition-colors group-hover:fill-brand-400" 
          />
          {/* Apex Circle */}
          <circle cx="16" cy="9.5" r="1.5" className="fill-brand-400" />
        </svg>
      </div>

      {/* Typography Brand Mark */}
      {!isCollapsed && (
        <div className="flex flex-col whitespace-nowrap">
          <div className="flex items-baseline gap-1">
            <span className="font-extrabold text-xl tracking-tight text-surface-900 group-hover:text-brand-700 transition-colors">
              AsaMaria
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-600" />
          </div>
          <span className="text-[9px] tracking-[0.22em] text-slate-500 font-mono uppercase font-semibold">
            Homes & Lifestyle
          </span>
        </div>
      )}
    </Link>
  );
}