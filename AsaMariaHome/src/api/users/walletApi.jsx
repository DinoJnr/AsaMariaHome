// walletApi.jsx
import axiosInstance from '../axiosInstance';

/**
 * Fetch wallet overview, caution escrows, bank accounts & transactions.
 * Backend route: GET /api/wallet
 */
export const fetchWalletOverview = async () => {
  try {
    const response = await axiosInstance.get('/wallet/view');
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Fund user wallet (Deposit).
 * Backend route: POST /api/wallet/topup
 */
export const topUpWalletApi = async (amount) => {
  try {
    const response = await axiosInstance.post('/wallet/topup', { amount });
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Withdraw funds from wallet to a bank account.
 * Backend route: POST /api/wallet/withdraw
 */
export const withdrawWalletApi = async (amount, bankAccount, pin) => {
  try {
    const response = await axiosInstance.post('/wallet/withdraw', { amount, bankAccount, pin });
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Request caution fee refund post-checkout.
 * Backend route: POST /api/wallet/refund-request
 */
export const applyRefundApi = async (bookingId, pin) => {
  try {
    const response = await axiosInstance.post('/wallet/refund-request', { bookingId, pin });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getWalletOverviewApi = fetchWalletOverview;
export const requestCautionRefundApi = applyRefundApi;