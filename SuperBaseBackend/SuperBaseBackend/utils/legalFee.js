// utils/legalFee.js
// One place that decides AsaMaria's cut of a legal fee.
// PERCENT fees (legalFeePercent set): platform keeps 5% of the total fee, the firm gets 95%.
// FLAT fees (title searches, legalFeePercent null): the whole amount goes to the firm, platform cut is 0.
import { PLATFORM_SHARE_RATIO } from './fees.js';

export const legalPlatformShare = (activity) => {
  const fee = Number(activity?.legalFee) || 0;
  const isPercentFee = Number(activity?.legalFeePercent) > 0;
  if (!isPercentFee || fee <= 0) return 0;
  return Math.round(fee * PLATFORM_SHARE_RATIO * 100) / 100;
};
