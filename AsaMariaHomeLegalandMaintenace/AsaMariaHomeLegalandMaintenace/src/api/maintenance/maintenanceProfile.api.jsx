import axiosInstance from '../axiosInstance';

/**
 * Fetch profile data for the authenticated user.
 * Backend route: GET /users/me
 */
export const getUserProfileApi = async () => {
  try {
    const response = await axiosInstance.get('/users/me');
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const fetchUserProfileApi = getUserProfileApi;

/**
 * Update user personal details and/or profile photo.
 * Backend route: PATCH /users/update
 */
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

/**
 * Update the user's 4-digit transaction PIN.
 * Backend route: PATCH /users/pin
 */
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