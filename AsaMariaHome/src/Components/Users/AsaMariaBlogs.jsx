import React from 'react';
import { ArrowRight, Clock, User, Sparkles } from 'lucide-react';

export function AsaMariaBlogs() {
  const blogs = [
    { 
      id: 1, 
      title: 'Apartment Hunting 101: Finding Your Perfect Space', 
      date: '15 May 2026', 
      readTime: '4 min read',
      author: 'AsaMaria Editorial',
      tag: 'Apartment',
      image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=600&q=80'
    },
    { 
      id: 2, 
      title: 'Redefining Luxury: Modern Amenities in Villa Living', 
      date: '12 May 2026', 
      readTime: '6 min read',
      author: 'Architectural Digest',
      tag: 'Villa',
      image: 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=600&q=80'
    },
    { 
      id: 3, 
      title: 'Villa Hosting 101: Tips for Entertaining in Style', 
      date: '10 May 2026', 
      readTime: '5 min read',
      author: 'Hospitality Team',
      tag: 'Hosting',
      image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=80'
    },
  ];

  return (
    <section className="my-16 space-y-8 max-w-7xl mx-auto px-4">
      {/* SECTION HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200/60 pb-5">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-mono font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Insights & Guides
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Our Latest Articles
          </h2>
        </div>

        <button className="inline-flex items-center gap-2 text-xs font-extrabold text-brand-600 hover:text-brand-700 group transition-colors">
          <span>Explore All Articles</span>
          <div className="p-1.5 rounded-full bg-brand-50 group-hover:bg-brand-100 transition-colors">
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </div>
        </button>
      </div>

      {/* BLOG GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {blogs.map((b) => (
          <article 
            key={b.id} 
            className="group bg-white border border-slate-200/80 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:border-slate-300 transition-all duration-300 flex flex-col justify-between"
          >
            <div>
              {/* IMAGE WRAPPER */}
              <div className="h-48 bg-slate-900 relative overflow-hidden">
                <img 
                  src={b.image} 
                  alt={b.title} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out opacity-95 group-hover:opacity-100"
                />
                <span className="absolute top-3 left-3 bg-slate-900/70 backdrop-blur-md text-white text-[10px] font-mono font-bold px-3 py-1 rounded-full border border-white/20 shadow-sm uppercase tracking-wider">
                  {b.tag}
                </span>
              </div>

              {/* CARD CONTENT */}
              <div className="p-5 space-y-3">
                <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    {b.readTime}
                  </span>
                  <span>•</span>
                  <span>{b.date}</span>
                </div>

                <h3 className="font-extrabold text-slate-900 text-sm leading-snug group-hover:text-brand-600 transition-colors line-clamp-2">
                  {b.title}
                </h3>
              </div>
            </div>

            {/* CARD FOOTER */}
            <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-slate-100 mt-2 text-xs">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <User className="w-3.5 h-3.5 text-slate-400" />
                {b.author}
              </span>

              <button className="font-bold text-brand-600 group-hover:text-brand-700 flex items-center gap-1 text-xs">
                <span>Read</span>
                <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}