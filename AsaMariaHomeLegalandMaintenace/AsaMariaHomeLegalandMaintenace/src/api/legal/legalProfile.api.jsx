// api/legal/legalProfile.api.js
import axiosInstance from '../axiosInstance';

export const getLegalProfileApi = () => axiosInstance.get('/legalprofile/profile');

export const updateFirmIdentityApi = (data) =>
  axiosInstance.put('/legalprofile/profile/firm-identity', data);

export const updateAccountSecurityApi = (data) =>
  axiosInstance.put('/legalprofile/profile/account-security', data);

export const updateProfileApi = async (profileData, avatarFile = null) => {
  try {
    if (avatarFile) {
      const formData = new FormData();

      Object.keys(profileData).forEach((key) => {
        if (profileData[key] !== undefined && profileData[key] !== null) {
          formData.append(key, profileData[key]);
        }
      });

      formData.append('avatar', avatarFile);

      const response = await axiosInstance.patch('/users/update', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    }

    const response = await axiosInstance.patch('/users/update', profileData);
    return response.data;
  } catch (error) {
    throw error;
  }
};



export const updateTransactionPinApi = async (pin, currentPin) => {
  try {
    const response = await axiosInstance.patch('/users/pin', { pin, currentPin });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updatePinApi = updateTransactionPinApi;

/**
 * Add a new settlement bank account.
 * Backend route: POST /users/bank-accounts
 */
export const addBankAccountApi = async (bankData) => {
  try {
    const response = await axiosInstance.post('/users/bank-accounts', bankData);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Remove a settlement bank account by ID.
 * Backend route: DELETE /users/bank-accounts/:bankId
 */
export const removeBankAccountApi = async (bankId) => {
  try {
    const response = await axiosInstance.delete(`/users/bank-accounts/${bankId}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Update notification preferences.
 * Backend route: PATCH /users/profile/notifications
 */
export const updateNotificationsApi = async (notificationPreferences) => {
  try {
    const response = await axiosInstance.patch('/users/profile/notifications', notificationPreferences);
    return response.data;
  } catch (error) {
    throw error;
  }
};