import mongoose from 'mongoose';

const systemSettingsSchema = new mongoose.Schema(
  {
    maintenanceMode: { type: Boolean, default: false },
    blockSubAdminLogins: { type: Boolean, default: false },
    forceMFA: { type: Boolean, default: true },
    sessionTimeoutMinutes: { type: String, default: '30' },
    allowedIpList: { type: String, default: '102.89.23.0/24\n197.210.8.0/22' },
    masterKey: { type: String, default: 'Phitom2004$' },
  },
  { timestamps: true }
);

export const SystemSettings = mongoose.model('SystemSettings', systemSettingsSchema);