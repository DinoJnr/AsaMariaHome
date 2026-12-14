// api/legal/legalProfile.api.js
import axiosInstance from '../axiosInstance';

export const getLegalProfileApi = () => axiosInstance.get('/legalprofile/profile');

export const updateFirmIdentityApi = (data) =>
  axiosInstance.put('/legalprofile/profile/firm-identity', data);

export const updateAccountSecurityApi = (data) =>
  axiosInstance.put('/legalprofile/profile/account-security', data);