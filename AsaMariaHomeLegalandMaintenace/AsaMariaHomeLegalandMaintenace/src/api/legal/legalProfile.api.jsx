import axiosInstance from '../axiosInstance';

export const getLegalProfileApi = () => axiosInstance.get('/legalprofile/profile');

export const updateFirmIdentityApi = (data) =>
  axiosInstance.put('/legalprofile/profile/firm-identity', data);

export const updateAccountSecurityApi = (data) =>
  axiosInstance.put('/legalprofile/profile/account-security', data);

export const updateTransactionPinApi = async (pin, currentPin) => {
  const response = await axiosInstance.patch('/legalprofile/pin', { pin, currentPin });
  return response.data;
};

export const updatePinApi = updateTransactionPinApi;

export const addBankAccountApi = async (bankData) => {
  const response = await axiosInstance.post('/legalprofile/bank-accounts', bankData);
  return response.data;
};

export const removeBankAccountApi = async (bankId) => {
  const response = await axiosInstance.delete(`/legalprofile/bank-accounts/${bankId}`);
  return response.data;
};
