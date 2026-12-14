import { SystemSettings } from '../../models/settings/SystemSettings.model.js';

// Get Current System Settings
export const getSystemSettings = async (req, res) => {
  try {
    let settings = await SystemSettings.findOne();
    
    // Create initial settings document if none exists
    if (!settings) {
      settings = await SystemSettings.create({});
    }

    return res.status(200).json(settings);
  } catch (error) {
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

// Update Core System Settings (Super Admin Only)
export const updateSystemSettings = async (req, res) => {
  try {
    const { 
      maintenanceMode, 
      blockSubAdminLogins, 
      forceMFA, 
      sessionTimeoutMinutes, 
      allowedIpList, 
      masterKey 
    } = req.body;

    let settings = await SystemSettings.findOne();
    if (!settings) {
      settings = new SystemSettings();
    }

    if (maintenanceMode !== undefined) settings.maintenanceMode = maintenanceMode;
    if (blockSubAdminLogins !== undefined) settings.blockSubAdminLogins = blockSubAdminLogins;
    if (forceMFA !== undefined) settings.forceMFA = forceMFA;
    if (sessionTimeoutMinutes) settings.sessionTimeoutMinutes = sessionTimeoutMinutes;
    if (allowedIpList !== undefined) settings.allowedIpList = allowedIpList;
    if (masterKey) settings.masterKey = masterKey;

    await settings.save();

    return res.status(200).json({
      message: 'High-security policy changes applied and deployed to system gateway.',
      settings,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error.', error: error.message });
  }
};