// scripts/backfillPlatformProfit.js
//
// One-time, SAFE backfill so historical Net Platform Profit reconciles.
//   Dry run (default, writes nothing):  node scripts/backfillPlatformProfit.js
//   Apply the changes:                  node scripts/backfillPlatformProfit.js --apply
//
// It only fills in MISSING profit fields. It never changes balances, wallets, payouts or any amount
// that was actually paid. Running it twice is harmless (records that already have a value are skipped).
//
//  1. Agents / property sales: Activity.platformFee = 5% of agencyFee   (only where it is missing or 0)
//  2. Legal fees:              Activity.legalPlatformFee = 5% of legalFee (paid, percentage-based fees only;
//                              flat title-search fees go 100% to the firm, so they stay 0)
//  3. Fieldwork / maintenance: REPORT ONLY. Lists completed tickets whose 5% never reached the ledger.
import 'dotenv/config';
import mongoose from 'mongoose';
import Activity from '../models/user/Activity.model.js';
import { OutwardTransaction } from '../models/finance/FinanceLedger.model.js';
import { MaintenanceTicket } from '../models/maintenance/MaintenanceTicket.model.js';
import {
  activityTotalsPipeline,
  outwardTotalsPipeline,
  AGENCY_PLATFORM_RATE,
  LEGAL_PLATFORM_RATE,
} from '../utils/profitAggregates.js';

const APPLY = process.argv.includes('--apply');
const naira = (n) => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const missing = (field) => ({ $or: [{ [field]: { $exists: false } }, { [field]: null }, { [field]: { $lte: 0 } }] });

const totals = async () => {
  const [a = {}] = await Activity.aggregate(activityTotalsPipeline());
  const [o = {}] = await OutwardTransaction.aggregate(outwardTotalsPipeline());
  return {
    agencyPlatformProfit: a.agencyPlatformProfit || 0,
    legalPlatformProfit: a.legalPlatformProfit || 0,
    outwardPlatformFees: o.platformFee || 0,
  };
};

const main = async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set (run this from the backend folder with your .env).');
  await mongoose.connect(process.env.MONGO_URI);
  console.log(APPLY ? '*** APPLY MODE: changes will be written ***\n' : '*** DRY RUN: nothing will be written (add --apply to write) ***\n');

  // 1) Agent / property sale commission
  const agencyDocs = await Activity.find({
    status: { $ne: 'Cancelled' },
    agencyFee: { $gt: 0 },
    ...missing('platformFee'),
  }).select('agencyFee').lean();
  const agencyOps = agencyDocs.map((d) => ({
    updateOne: { filter: { _id: d._id }, update: { $set: { platformFee: round2(d.agencyFee * AGENCY_PLATFORM_RATE) } } },
  }));
  const agencySum = agencyDocs.reduce((a, d) => a + round2(d.agencyFee * AGENCY_PLATFORM_RATE), 0);
  console.log(`1) Agent/property commission: ${agencyDocs.length} activities missing platformFee -> ${naira(agencySum)}`);

  // 2) Legal fee commission (percentage-based, already paid)
  const legalDocs = await Activity.find({
    legalFeeStatus: 'Paid',
    legalFee: { $gt: 0 },
    legalFeePercent: { $gt: 0 },
    ...missing('legalPlatformFee'),
  }).select('legalFee').lean();
  const legalOps = legalDocs.map((d) => ({
    updateOne: { filter: { _id: d._id }, update: { $set: { legalPlatformFee: round2(d.legalFee * LEGAL_PLATFORM_RATE) } } },
  }));
  const legalSum = legalDocs.reduce((a, d) => a + round2(d.legalFee * LEGAL_PLATFORM_RATE), 0);
  console.log(`2) Legal fee commission:      ${legalDocs.length} paid activities missing legalPlatformFee -> ${naira(legalSum)}`);

  // 3) Fieldwork / maintenance: report only
  const tickets = await MaintenanceTicket.find({ status: 'COMPLETED_AND_PAID', platformFee: { $gt: 0 } })
    .select('jobId platformFee').lean();
  const ledgered = new Set(
    (await OutwardTransaction.find({ platformFeeEarned: { $gt: 0 }, propertyId: { $in: tickets.map((t) => t.jobId) } })
      .select('propertyId').lean()).map((t) => t.propertyId)
  );
  const unledgered = tickets.filter((t) => !ledgered.has(t.jobId));
  const unledgeredSum = unledgered.reduce((a, t) => a + (t.platformFee || 0), 0);
  console.log(`3) Fieldwork/maintenance:     ${unledgered.length} completed tickets with no ledger entry -> ${naira(unledgeredSum)} (report only)`);
  unledgered.slice(0, 20).forEach((t) => console.log(`     - ${t.jobId}  ${naira(t.platformFee)}`));

  const before = await totals();
  console.log('\nDashboard totals BEFORE this run:');
  console.log(`   Agent/property profit : ${naira(before.agencyPlatformProfit)}`);
  console.log(`   Legal profit          : ${naira(before.legalPlatformProfit)}`);
  console.log(`   Fieldwork/caution fees: ${naira(before.outwardPlatformFees)}`);
  console.log('(The dashboard already derives missing values at read time, so these totals are the same before and after;');
  console.log(' the backfill makes the stored fields match so reports and exports agree.)');

  if (APPLY) {
    if (agencyOps.length) await Activity.bulkWrite(agencyOps, { ordered: false });
    if (legalOps.length) await Activity.bulkWrite(legalOps, { ordered: false });
    const after = await totals();
    console.log('\nApplied. Totals AFTER:');
    console.log(`   Agent/property profit : ${naira(after.agencyPlatformProfit)}`);
    console.log(`   Legal profit          : ${naira(after.legalPlatformProfit)}`);
    console.log(`   Fieldwork/caution fees: ${naira(after.outwardPlatformFees)}`);
  } else {
    console.log('\nDry run only. Re-run with --apply to write the stored fields.');
  }
  await mongoose.disconnect();
};

main().catch(async (e) => {
  console.error('Backfill failed:', e.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
