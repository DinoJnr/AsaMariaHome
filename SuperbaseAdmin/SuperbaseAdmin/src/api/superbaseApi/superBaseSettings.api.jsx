import axiosInstance from '../axiosInstance';

/**
 * Get Core System Settings
 * Endpoint: GET /superbase/settings
 */
export const getSystemSettingsApi = async () => {
  try {
    const response = await axiosInstance.get('/superbase/settings');
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Update System Settings
 * Endpoint: PUT /superbase/settings
 */
export const updateSystemSettingsApi = async (settingsData) => {
  try {
    const response = await axiosInstance.put('/superbase/settings', settingsData);
    return response.data;
  } catch (error) {
    throw error;
  }
};