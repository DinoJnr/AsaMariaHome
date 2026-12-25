// node scripts/verifyAuditChain.js [AUTH|FINANCE|ADMIN|ACCOUNT]   (run daily from cron; alert on non-zero exit)
import 'dotenv/config';
import mongoose from 'mongoose';
import { AuditLog } from '../models/audit/AuditLog.model.js';
import { verifyRecords } from '../utils/audit.js';

const streams = process.argv[2] ? [process.argv[2]] : ['AUTH', 'FINANCE', 'ADMIN', 'ACCOUNT'];
await mongoose.connect(process.env.MONGO_URI);
let bad = 0;
for (const stream of streams) {
  const records = await AuditLog.find({ stream, seq: { $type: 'number' } }).sort({ seq: 1 }).lean();
  const problem = verifyRecords(process.env.AUDIT_HMAC_KEY, records);
  console.log(problem ? `FAIL ${stream}: seq ${problem.seq}: ${problem.problem}` : `OK   ${stream}: ${records.length} entries verified`);
  if (problem) bad += 1;
}
await mongoose.disconnect();
process.exit(bad ? 1 : 0);
