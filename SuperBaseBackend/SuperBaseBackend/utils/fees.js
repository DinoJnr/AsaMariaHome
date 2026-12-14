// Mirror of the frontend rules in Assignlegalapi.jsx. Keep both in sync.
export const DEFAULT_LEGAL_PERCENT = 9;
export const MIN_LEGAL_PERCENT = 5;
export const PLATFORM_SHARE_RATIO = 0.05; // Platform takes 5% of whatever rate is sent

export const computeFeeSplit = (propertyValue, totalPercent) => {
  const total = Number(totalPercent) || 0;
  const value = Number(propertyValue) || 0;

  // Platform takes 5% of the total legal percentage (e.g., 5% of 9% = 0.45%)
  const platformPercent = +(total * PLATFORM_SHARE_RATIO).toFixed(4);
  // Firm gets the remaining 95% of the total legal percentage
  const firmPercent = +(total - platformPercent).toFixed(4);

  return {
    propertyValue: value,
    totalPercent: total,
    firmPercent,
    platformPercent,
    totalAmount: Math.round((value * total) / 100),
    firmAmount: Math.round((value * firmPercent) / 100),
    platformAmount: Math.round((value * platformPercent) / 100),
  };
};