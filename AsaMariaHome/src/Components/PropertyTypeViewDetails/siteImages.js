/**
 * Every photo used on the home page sections, in one place.
 * Each slot has its own image. To swap one, change the URL (or use a local
 * path such as '/images/home/hero-buy.jpg' from your /public folder).
 * Replace these placeholders with your own Lagos / Abuja / PH property and
 * construction photos before launch.
 */
const u = (id, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

export const SITE_IMAGES = {
  // Hero search banner: photo changes with the Buy / Rent / Short-Let tab
  hero: {
    buy: u('photo-1600585154340-be6161a56a0c', 2000),
    rent: u('photo-1560448204-e02f11c3d0e2', 2000),
    'short-let': u('photo-1512917774080-9991f1c4c750', 2000),
  },

  // About page
  about: {
    hero: u('photo-1486406146926-c627a92ad1ab', 2000),
    // Photo on the floating "Verified Listing" card in the hero
    heroCard: u('photo-1600596542815-ffad4c1539a9', 900),
    services: [
      u('photo-1564013799919-ab600027ffc6', 900), // Verified listings
      u('photo-1504307651254-35680f356dfd', 900), // Build your dream home
      u('photo-1560518883-ce09059eeffa', 900),    // Deposit wallet / keys
      u('photo-1450101499163-c8848c66ca85', 900), // Fraud prevention / documents
    ],
    mission: u('photo-1545324418-cc1a3fa10c00', 1400),
    vision: u('photo-1613490493576-7fde63acd811', 1400),
    cta: u('photo-1600607687939-ce8a6c25118c', 2000),
    // Add a real photo of the founder, e.g. '/images/home/founder.jpg'.
    // While this is null the "AP" monogram is shown.
    founder: null,
  },

  // "How AsaMaria Works": one per step
  process: [
    u('photo-1568605114967-8130f3a36994', 800), // Discover
    u('photo-1522708323590-d24dbb6b0267', 800), // Schedule a visit
    u('photo-1600047509807-ba8f99d2cdde', 800), // Inspection
    u('photo-1521791136064-7986c2920216', 800), // Finalize & escrow
  ],

  // Build Your Home landing page
  build: {
    hero: u('photo-1541888946425-d81bb19240f5', 2000),
    pillars: [
      u('photo-1503387762-592deb58ef4e', 900), // Scam-free escrow / site inspection
      u('photo-1581094794329-c8112a89af12', 900), // Transparent BOQ / plans
      u('photo-1504307651254-35680f356dfd', 900), // Managed project managers / site
    ],
  },

  why: u('photo-1554469384-e58fac16e23a', 2000),
  contact: u('photo-1600566753190-17f0baa2a6c3', 1200),
};