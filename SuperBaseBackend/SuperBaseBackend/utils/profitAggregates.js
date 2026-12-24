// utils/profitAggregates.js
// Full-collection totals for the Executive Dashboard (no 200-row display window).
// Per-document rule: use the stored profit field when it is > 0, otherwise derive it,
// so records written before the field existed are still counted.
import { PLATFORM_SHARE_RATIO } from './fees.js';

export const AGENCY_PLATFORM_RATE = 0.05; // AsaMaria keeps 5% of the agency fee
export const LEGAL_PLATFORM_RATE = PLATFORM_SHARE_RATIO; // 5% of a percentage-based legal fee

const n = (path) => ({ $ifNull: [path, 0] });

export const activityTotalsPipeline = () => [
  { $match: { status: { $ne: 'Cancelled' } } },
  {
    $project: {
      paid: {
        $ifNull: ['$totalPaid', { $add: [n('$propertyPrice'), n('$agencyFee'), n('$cautionFee')] }],
      },
      agencyPlatform: {
        $cond: [
          { $gt: [n('$platformFee'), 0] },
          '$platformFee',
          { $round: [{ $multiply: [n('$agencyFee'), AGENCY_PLATFORM_RATE] }, 2] },
        ],
      },
      legalPaid: { $cond: [{ $eq: ['$legalFeeStatus', 'Paid'] }, n('$legalFee'), 0] },
      legalPlatform: {
        $cond: [
          { $eq: ['$legalFeeStatus', 'Paid'] },
          {
            $cond: [
              { $gt: [n('$legalPlatformFee'), 0] },
              '$legalPlatformFee',
              {
                $cond: [
                  { $gt: [n('$legalFeePercent'), 0] },
                  { $round: [{ $multiply: [n('$legalFee'), LEGAL_PLATFORM_RATE] }, 2] },
                  0,
                ],
              },
            ],
          },
          0,
        ],
      },
    },
  },
  {
    $group: {
      _id: null,
      propertySalesIn: { $sum: '$paid' },
      agencyPlatformProfit: { $sum: '$agencyPlatform' },
      legalFeesIn: { $sum: '$legalPaid' },
      legalPlatformProfit: { $sum: '$legalPlatform' },
    },
  },
];

export const outwardTotalsPipeline = () => [
  {
    $group: {
      _id: null,
      paidOut: { $sum: { $ifNull: ['$providerNetPaid', n('$grossInvoice')] } },
      platformFee: { $sum: n('$platformFeeEarned') },
    },
  },
];
