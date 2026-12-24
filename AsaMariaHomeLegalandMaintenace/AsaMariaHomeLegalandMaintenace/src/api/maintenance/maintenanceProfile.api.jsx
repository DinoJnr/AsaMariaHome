import axiosInstance from '../axiosInstance';

/**
 * Update the artisan's 4-digit transaction PIN.
 * Backend route: PATCH /maintenance-profile/pin
 */
export const updateTransactionPinApi = async (pin, currentPin) => {
  const response = await axiosInstance.patch('/maintenance-profile/pin', { pin, currentPin });
  return response.data;
};

export const updatePinApi = updateTransactionPinApi;

/**
 * Add a new settlement bank account.
 * Backend route: POST /maintenance-profile/bank-accounts
 */
export const addBankAccountApi = async (bankData) => {
  const response = await axiosInstance.post('/maintenance-profile/bank-accounts', bankData);
  return response.data;
};

/**
 * Remove a settlement bank account by ID.
 * Backend route: DELETE /maintenance-profile/bank-accounts/:bankId
 */
export const removeBankAccountApi = async (bankId) => {
  const response = await axiosInstance.delete(`/maintenance-profile/bank-accounts/${bankId}`);
  return response.data;
};