import crypto from 'crypto';

export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

export const formatBytes = (bytes) => {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

// e.g. DIR-2026-7F3K9Q (random suffix; unique index on the model + retry in controller)
export const makeDirectiveId = (kind) => {
  const prefix = kind === 'TITLE_SEARCH' ? 'TS' : 'DIR';
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 6);
  return `${prefix}-${new Date().getFullYear()}-${suffix}`;
};
