import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actorId: { type: String, default: null },
    actorRole: { type: String, default: 'ANONYMOUS' },
    email: { type: String, default: null, lowercase: true, trim: true },
    action: { type: String, required: true },
    targetId: { type: String, default: null },
    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    status: { type: String, enum: ['SUCCESS', 'FAILURE'], required: true },
    metadata: { type: Object, default: {} },
    timestamp: { type: Date, default: Date.now },
    signature: { type: String, required: true },
  },
  { versionKey: false }
);

auditLogSchema.index({ actorId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, status: 1, timestamp: -1 });
auditLogSchema.index({ targetId: 1, timestamp: -1 });
auditLogSchema.index({ ipAddress: 1, timestamp: -1 });
auditLogSchema.index({ timestamp: -1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);