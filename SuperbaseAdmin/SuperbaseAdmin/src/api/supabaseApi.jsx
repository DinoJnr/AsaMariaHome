import axiosInstance from './axiosInstance';

/**
 * Login SuperBase Admin / Sub-Admin
 * Endpoint: POST /superbiz/login
 */
export const loginSuperBaseAdminApi = async (credentials) => {
  try {
    const response = await axiosInstance.post('/superbiz/login', credentials);
    const token = response.data?.token || response.data?.accessToken;
    const adminObj = response.data?.admin || response.data?.data?.admin || {};

    const account = {
      ...adminObj,
      role: adminObj.role || 'SUB_ADMIN',
    };

    if (token) {
      localStorage.setItem('superbase_token', token);
      localStorage.setItem('user', JSON.stringify(account));
    }
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Fetch Current Admin Profile
 * Endpoint: GET /superbiz/profile
 */
export const getAdminProfileApi = async () => {
  try {
    const response = await axiosInstance.get('/superbiz/profile');
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Update Profile Details (Full Name, Phone, Designation)
 * Endpoint: PUT /superbiz/profile
 */
export const updateAdminProfileApi = async (profileData) => {
  try {
    const response = await axiosInstance.put('/superbiz/profile', profileData);
    const updatedAdmin = response.data?.admin || {};

    // Keep localStorage synchronized so top navbar updates name immediately
    const currentStored = JSON.parse(localStorage.getItem('user') || '{}');
    const newAccount = { ...currentStored, ...updatedAdmin };
    localStorage.setItem('user', JSON.stringify(newAccount));

    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Update Passcode
 * Endpoint: PUT /superbiz/profile/password
 */
export const updateAdminPasswordApi = async (passwordData) => {
  try {
    const response = await axiosInstance.put('/superbiz/profile/password', passwordData);
    return response.data;
  } catch (error) {
    throw error;
  }
};


