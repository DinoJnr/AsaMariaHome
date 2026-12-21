// Run ONCE, after backing up the database and before using the new site wire:
//   MONGO_URI="..." node src/scripts/migrateConstructionBalances.js
import mongoose from 'mongoose';
import BuildProject from '../models/build/BuildProject.model.js';
import { FinancePayoutRequest, OutwardTransaction } from '../models/finance/FinanceLedger.model.js';

await mongoose.connect(process.env.MONGO_URI);
const sum = (list, key) => list.reduce((s, x) => s + (Number(x[key]) || 0), 0);

for (const p of await BuildProject.find({})) {
  const wires = await OutwardTransaction.find({
    propertyId: p.ticketId,
    description: /^Site Construction Disbursement Tranche/,
  }).lean();
  const payouts = await FinancePayoutRequest.find({
    projectId: p._id, streamId: 'construction-fee', stage: 'PAID',
  }).lean();
  p.sitePaidAmount = sum(wires, 'providerNetPaid');
  p.settledPartnerAmount = sum(payouts, 'payableAmount');
  await p.save({ validateBeforeSave: false });
  console.log(p.ticketId, 'site:', p.sitePaidAmount, 'partner:', p.settledPartnerAmount);
}
await mongoose.disconnect();
