import { BASE_URL } from '../config';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

export const fetchAgentWalletApi = async () => {
  const res = await fetch(`${BASE_URL}/agentw/wallet`, {
    headers: getAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to fetch wallet summary');
  return data;
};

export const fetchAgentTransactionsApi = async (params = {}) => {
  const queryParams = new URLSearchParams(params).toString();
  const endpoint = `${BASE_URL}/agentw/wallet/transactions${queryParams ? `?${queryParams}` : ''}`;

  const res = await fetch(endpoint, {
    headers: getAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to fetch transactions history');
  return data;
};

// pin is checked by the server before anything is created
export const requestAgentWithdrawalApi = async (amount, bankAccountId, pin) => {
  const res = await fetch(`${BASE_URL}/agentw/wallet/withdraw`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ amount, bankAccountId, pin }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to submit withdrawal request');
  return data;
};