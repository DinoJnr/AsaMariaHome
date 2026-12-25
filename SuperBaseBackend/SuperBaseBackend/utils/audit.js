// utils/audit.js  (replaces the current helper; same writeAudit/audit exports + auditIntent)
import crypto from 'crypto';
import { AuditLog, AuditChainHead } from '../models/audit/AuditLog.model.js';
import { HttpError } from './error.js';

const SECRET_KEYS = /pass|otp|pin|token|secret|authorization|cookie|accountnumber|cvv|card/i;

const redact = (value) => {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, SECRET_KEYS.test(k) ? '[REDACTED]' : redact(v)])
  );
};

export const stableStringify = (v) => {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stableStringify(v[k])}`).join(',')}}`;
};

export const chainHash = (key, prevHash, seq, record) =>
  crypto.createHmac('sha256', key).update(`${prevHash}|${seq}|${stableStringify(record)}`).digest('hex');

// Independent chains stop one hot document from throttling every write
export const streamFor = (action = '') => {
  if (/LOGIN|LOGOUT|REGISTER|OTP|PASSWORD|GATE/.test(action)) return 'AUTH';
  if (/PAYOUT|WIRE|DEPOSIT|WITHDRAW|ESCROW|CAUTION|TOPUP|REFUND|LEGAL_FEE/.test(action)) return 'FINANCE';
  if (/ADMIN|STAFF|PARTNER|ROLE|PORTAL|USER_ADMIN|SETTINGS/.test(action)) return 'ADMIN';
  return 'ACCOUNT';
};

const buildRecord = (req, event) =>
  JSON.parse(
    JSON.stringify({
      requestId: req.id || null,
      actorId: String(event.actorId || req.user?._id || '') || null,
      actorRole: event.actorRole || req.user?.role || 'ANONYMOUS',
      email: (event.email || req.user?.email || req.user?.companyEmail || '').toLowerCase() || null,
      action: event.action,
      targetId: event.targetId ? String(event.targetId) : null,
      ipAddress: req.ip || '',
      userAgent: String(req.get?.('user-agent') || '').slice(0, 300),
      status: event.status,
      metadata: redact(event.metadata || {}),
      timestamp: new Date(),
    })
  );

/**
 * writeAudit(req, event, { critical })
 *  - default (login/logout etc.): never blocks the request; failures are logged
 *  - critical: true  (money, roles, bank details): THROWS if the entry cannot be written, so the action can be blocked
 */
export async function writeAudit(req, event, { critical = false } = {}) {
  try {
    const key = process.env.AUDIT_HMAC_KEY;
    if (!key) throw new Error('AUDIT_HMAC_KEY missing');
    const record = buildRecord(req, event);
    const stream = streamFor(record.action);

    for (let attempt = 0; attempt < 6; attempt += 1) {
      const head = await AuditChainHead.findOneAndUpdate(
        { _id: stream },
        { $setOnInsert: { seq: 0, lastHash: 'GENESIS' } },
        { upsert: true, new: true }
      );
      const seq = head.seq + 1;
      const hash = chainHash(key, head.lastHash, seq, record);
      const moved = await AuditChainHead.updateOne({ _id: stream, seq: head.seq }, { $set: { seq, lastHash: hash } });
      if (moved.modifiedCount === 1) {
        await AuditLog.create({ ...record, stream, seq, prevHash: head.lastHash, hash });
        return true;
      }
    }
    throw new Error('audit chain contention');
  } catch (error) {
    console.error('AUDIT WRITE FAILED:', event.action, error.message);
    if (critical) throw error;
    return false;
  }
}

// Logs the outcome after the response is sent (good for most routes)
export const audit = (action, describe = () => ({})) => (req, res, next) => {
  res.on('finish', () => {
    writeAudit(req, {
      action,
      status: res.statusCode < 400 ? 'SUCCESS' : 'FAILURE',
      metadata: { httpStatus: res.statusCode },
      ...describe(req, res),
    });
  });
  next();
};

// Fail-closed: records the ATTEMPT first and blocks the action if the log is down (use on money/admin routes)
export const auditIntent = (action, describe = () => ({})) => async (req, _res, next) => {
  try {
    await writeAudit(req, { action, status: 'ATTEMPT', ...describe(req) }, { critical: true });
    next();
  } catch {
    next(new HttpError(503, 'Audit service unavailable. Action blocked for safety.'));
  }
};

// Pure check used by scripts/verifyAuditChain.js: returns the first problem or null
export const verifyRecords = (key, records) => {
  let prev = 'GENESIS';
  let expectedSeq = 1;
  for (const r of records) {
    if (r.seq !== expectedSeq) return { seq: expectedSeq, problem: `missing or reordered entry (found ${r.seq})` };
    if (r.prevHash !== prev) return { seq: r.seq, problem: 'prevHash does not match the previous entry' };
    const { stream, seq, prevHash, hash, _id, signature, ...rest } = r;
    const body = { ...rest, timestamp: new Date(rest.timestamp) };
    const record = JSON.parse(JSON.stringify(body));
    if (chainHash(key, prevHash, seq, record) !== hash) return { seq: r.seq, problem: 'entry was modified' };
    prev = hash;
    expectedSeq += 1;
  }
  return null;
};