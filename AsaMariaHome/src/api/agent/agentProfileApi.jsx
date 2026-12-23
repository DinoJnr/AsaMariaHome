import { BASE_URL } from '../config';
import { readJsonOrThrow } from '../transactionPin/transactionPinApi';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` })
  };
};

export const fetchAgentProfileApi = async () => {
  const res = await fetch(`${BASE_URL}/agents/me`, {
    headers: getAuthHeaders()
  });
  return readJsonOrThrow(res, 'Failed to fetch agent profile');
};

export const updateAgentProfileApi = async (formData, file) => {
  const token = localStorage.getItem('token');
  
  if (file) {
    const body = new FormData();
    Object.keys(formData).forEach((key) => body.append(key, formData[key]));
    body.append('avatar', file);

    const res = await fetch(`${BASE_URL}/agents/update`, {
      method: 'PATCH',
      headers: { ...(token && { Authorization: `Bearer ${token}` }) },
      body
    });
    if (!res.ok) throw new Error('Failed to update agent profile');
    return res.json();
  }

  const res = await fetch(`${BASE_URL}/agents/update`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify(formData)
  });
  return readJsonOrThrow(res, 'Failed to update agent profile');
};

// currentPin is required by the server when a PIN already exists
export const updateAgentPinApi = async (pin, currentPin) => {
  const res = await fetch(`${BASE_URL}/agents/pin`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ pin, currentPin })
  });
  return readJsonOrThrow(res, 'Failed to update PIN');
};

export const addAgentBankAccountApi = async (bankData) => {
  const res = await fetch(`${BASE_URL}/agents/bank-accounts`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(bankData)
  });
  return readJsonOrThrow(res, 'Failed to add bank account');
};

export const removeAgentBankAccountApi = async (bankId) => {
  const res = await fetch(`${BASE_URL}/agents/bank-accounts/${bankId}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  return readJsonOrThrow(res, 'Failed to remove bank account');
};

export const updateAgentNotificationsApi = async (notifications) => {
  const res = await fetch(`${BASE_URL}/agents/profile/notifications`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify(notifications)
  });
  return readJsonOrThrow(res, 'Failed to update notifications');
};