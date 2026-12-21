// src/services/constructionBalance.js  (single source of truth for partner balances)
import BuildProject from '../models/build/BuildProject.model.js';
import { ConstructionPartner } from '../models/construction/ConstructionPartner.model.js';
import { FinancePayoutRequest, PartnerFinanceWallet } from '../models/finance/FinanceLedger.model.js';

const num = (v) => Number(v) || 0;

// Client deposit = base x 1.125. Partner gets 10% of base, platform keeps 2.5%.
export const partnerShare = (project) =>
  Math.round((num(project.fundedAmount) / (1 + (num(project.serviceChargePercent) || 12.5) / 100)) * 0.1);

export async function getPartnerBalances(partnerId) {
  const [projects, requests] = await Promise.all([
    BuildProject.find({
      $or: [{ assignedPartner: partnerId }, { assignedPartner: null, quotingPartner: partnerId }],
    }).sort({ createdAt: 1 }).lean(),
    FinancePayoutRequest.find({
      beneficiaryId: partnerId,
      streamId: 'construction-fee',
      stage: { $in: ['INITIATED', 'IN_PROGRESS', 'PAID'] },
    }).lean(),
  ]);

  const rows = projects.map((p) => ({ projectId: String(p._id), earned: partnerShare(p), paid: 0, awaiting: 0 }));
  const byId = new Map(rows.map((r) => [r.projectId, r]));
  const unlinked = []; // requests Finance logged without a project
  let earned = 0, paid = 0, awaiting = 0;
  rows.forEach((r) => { earned += r.earned; });

  for (const req of requests) {
    const amount = num(req.payableAmount);
    const key = req.stage === 'PAID' ? 'paid' : 'awaiting';
    if (key === 'paid') paid += amount; else awaiting += amount;
    const row = byId.get(String(req.projectId));
    if (row) row[key] += amount;
    else unlinked.push({ key, amount });
  }

  // Spread unlinked amounts across the oldest projects so project figures match the totals
  for (const item of unlinked) {
    for (const row of rows) {
      const take = Math.min(item.amount, Math.max(0, row.earned - row.paid - row.awaiting));
      row[item.key] += take;
      item.amount -= take;
    }
  }
  rows.forEach((r) => { r.availableToInitiate = Math.max(0, r.earned - r.paid - r.awaiting); });

  return {
    earned,
    paid,
    awaiting,
    unpaid: Math.max(0, earned - paid), // only drops when marked PAID
    availableToInitiate: Math.max(0, earned - paid - awaiting),
    projects: rows,
  };
}

export async function syncConstructionPartnerWallet(partnerId, partnerDoc = null) {
  const [balances, partner] = await Promise.all([
    getPartnerBalances(partnerId),
    partnerDoc || ConstructionPartner.findById(partnerId),
  ]);
  const wallet = await PartnerFinanceWallet.findOneAndUpdate(
    { partnerId },
    {
      $setOnInsert: { partnerModel: 'ConstructionPartner' },
      $set: {
        availableBalance: balances.unpaid,
        totalPaidOut: balances.paid,
        bankName: partner?.bankName || 'Partner Settlement Bank',
        accountNumber: partner?.accountNumber || 'On File',
        accountName: partner?.accountName || partner?.companyName || '',
      },
    },
    { upsert: true, new: true }
  );
  return { wallet, balances };
}

// Stops double-clicks creating two requests for the same money (single server instance only)
const locks = new Map();
export async function withPartnerLock(partnerId, task) {
  const key = String(partnerId);
  const run = (locks.get(key) || Promise.resolve()).catch(() => {}).then(task);
  locks.set(key, run);
  try { return await run; } finally { if (locks.get(key) === run) locks.delete(key); }
}
