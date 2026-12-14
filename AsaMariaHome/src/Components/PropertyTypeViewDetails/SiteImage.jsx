import React, { useState } from 'react';

/**
 * Decorative photo that fills its (relatively positioned) parent.
 * If the image fails to load it renders nothing, so the parent's
 * gradient background shows instead of a broken-image icon.
 */
export function SiteImage({ src, className = '', eager = false }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={`absolute inset-0 w-full h-full object-cover ${className}`}
    />
  );
}
