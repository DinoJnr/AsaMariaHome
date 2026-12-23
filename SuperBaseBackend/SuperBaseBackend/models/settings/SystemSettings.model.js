import mongoose from 'mongoose';

const systemSettingsSchema = new mongoose.Schema(
  {
    maintenanceMode: { type: Boolean, default: false },
    blockSubAdminLogins: { type: Boolean, default: false },
    forceMFA: { type: Boolean, default: true },
    sessionTimeoutMinutes: { type: String, enum: ['15', '30', '60', '120'], default: '30' },
    allowedIpList: { type: String, default: '' }, // empty = allow every IP
    masterKey: { type: String, default: '', select: false }, // bcrypt hash only
  },
  { timestamps: true }
);

export const SystemSettings = mongoose.model('SystemSettings', systemSettingsSchema);