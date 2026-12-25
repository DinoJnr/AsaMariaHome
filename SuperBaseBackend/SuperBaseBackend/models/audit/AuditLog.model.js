// models/audit/AuditLog.model.js  (replaces the current model)
// Append-only, hash-chained audit trail. Old rows (HMAC `signature`, no chain fields) stay readable.
import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    // chain fields (set by writeAudit only)
    stream: { type: String, default: null }, // AUTH | FINANCE | ADMIN | ACCOUNT
    seq: { type: Number, default: null },
    prevHash: { type: String, default: null },
    hash: { type: String, default: null },
    signature: { type: String, default: null }, // legacy rows

    requestId: { type: String, default: null },
    actorId: { type: String, default: null },
    actorRole: { type: String, default: 'ANONYMOUS' },
    email: { type: String, default: null, lowercase: true, trim: true },
    action: { type: String, required: true },
    targetId: { type: String, default: null },
    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    status: { type: String, enum: ['SUCCESS', 'FAILURE', 'ATTEMPT'], required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    timestamp: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

auditLogSchema.index({ stream: 1, seq: 1 }, { unique: true, partialFilterExpression: { seq: { $type: 'number' } } });
auditLogSchema.index({ actorId: 1, timestamp: -1 });
auditLogSchema.index({ email: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, status: 1, timestamp: -1 });
auditLogSchema.index({ targetId: 1, timestamp: -1 });
auditLogSchema.index({ ipAddress: 1, timestamp: -1 });
auditLogSchema.index({ timestamp: -1 });

// Append-only: the app can insert, never change or remove
const BLOCKED = ['updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndReplace', 'replaceOne',
  'findOneAndDelete', 'deleteOne', 'deleteMany'];
BLOCKED.forEach((op) =>
  auditLogSchema.pre(op, function () {
    throw new Error('AuditLog is append-only.');
  })
);
auditLogSchema.pre('save', function (next) {
  if (!this.isNew) return next(new Error('AuditLog is append-only.'));
  next();
});

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);

// One tiny head document per stream keeps the chain ordered under concurrency
const headSchema = new mongoose.Schema(
  { _id: String, seq: { type: Number, default: 0 }, lastHash: { type: String, default: 'GENESIS' } },
  { versionKey: false }
);
export const AuditChainHead = mongoose.model('AuditChainHead', headSchema);