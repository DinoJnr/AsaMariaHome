import React from 'react';
import { AsaMariaHero } from '../Users/AsaMariaHero';
import { AsaMariaPopularProperties } from '../Users/AsaMariaPopularProperties';
import { AsaMariaOurProcess } from '../Users/AsaMariaOurProcess';
import { AsaMariaWhyChooseUs } from '../Users/AsaMariaWhyChooseUs';
import { AsaMariaPopularLocations } from '../Users/AsaMariaPopularLocations';
import { AsaMariaContactInquiry } from '../Users/AsaMariaContactInquiry';
import { AsaMariaTestimonials } from '../Users/AsaMariaTestimonials';
import { AsaMariaEstateAdvisors } from '../Users/AsaMariaEstateAdvisors';
import { AsaMariaBlogs } from '../Users/AsaMariaBlogs';
import { AsaMariaFAQ } from '../Users/AsaMariaFAQ';
import { AsaMariaFooter } from '../Users/AsaMariaFooter';
import { AsaMariaNewListings } from './AsaMariaNewListings';

export function AsaMariaHome() {
  return (
    <div className="space-y-16 w-full min-w-0 scroll-smooth">
      <AsaMariaHero />
      <AsaMariaPopularProperties />
      <AsaMariaNewListings/>
      <AsaMariaOurProcess />
      <AsaMariaWhyChooseUs />
      <AsaMariaPopularLocations />

      {/* CONTACT SECTION ANCHOR */}
      <section id="contact">
        <AsaMariaContactInquiry />
      </section>

      <AsaMariaTestimonials />
      <AsaMariaEstateAdvisors />

      {/* BLOGS SECTION ANCHOR */}
      <section id="blogs">
        <AsaMariaBlogs />
      </section>

      <AsaMariaFAQ />
      <AsaMariaFooter />
    </div>
  );
}