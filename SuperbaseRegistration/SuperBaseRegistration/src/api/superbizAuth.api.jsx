// superbizAuth.api.jsx
import axiosInstance from './axiosInstance';

// Authenticate System Gateway (Master Passcode Validation)
export const authenticateMasterPasscodeApi = async (masterPasscode) => {
  const response = await axiosInstance.post('/superbiz/gate-auth', { masterPasscode });
  
  // Save token across all local storage keys so axiosInstance attaches it automatically
  if (response.data?.token) {
    localStorage.setItem('superbiz_token', response.data.token);
    localStorage.setItem('superbase_token', response.data.token);
    localStorage.setItem('token', response.data.token);
  }
  
  return response.data;
};

// Fetch All Registered Admins
export const fetchSuperBizAdminsApi = async () => {
  const response = await axiosInstance.get('/superbiz/admins');
  return response.data;
};

// Register New SuperBiz Admin (Super Admin or Sub Admin)
export const registerSuperBizAdminApi = async (adminData) => {
  const response = await axiosInstance.post('/superbiz/register', adminData);
  return response.data;
};

// Toggle Admin Status (ACTIVE <-> SUSPENDED)
export const toggleAdminStatusApi = async (id) => {
  const response = await axiosInstance.patch(`/superbiz/admins/${id}/status`);
  return response.data;
};

// Delete Admin Account
export const deleteAdminApi = async (id) => {
  const response = await axiosInstance.delete(`/superbiz/admins/${id}`);
  return response.data;
};