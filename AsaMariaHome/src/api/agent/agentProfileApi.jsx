import { BASE_URL } from '../config';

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
  if (!res.ok) throw new Error('Failed to fetch agent profile');
  return res.json();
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
  if (!res.ok) throw new Error('Failed to update agent profile');
  return res.json();
};

export const updateAgentPinApi = async (pin) => {
  const res = await fetch(`${BASE_URL}/agents/pin`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ pin })
  });
  if (!res.ok) throw new Error('Failed to update PIN');
  return res.json();
};

export const addAgentBankAccountApi = async (bankData) => {
  const res = await fetch(`${BASE_URL}/agents/bank-accounts`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(bankData)
  });
  if (!res.ok) throw new Error('Failed to add bank account');
  return res.json();
};

export const removeAgentBankAccountApi = async (bankId) => {
  const res = await fetch(`${BASE_URL}/agents/bank-accounts/${bankId}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  if (!res.ok) throw new Error('Failed to remove bank account');
  return res.json();
};

export const updateAgentNotificationsApi = async (notifications) => {
  const res = await fetch(`${BASE_URL}/agents/profile/notifications`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify(notifications)
  });
  if (!res.ok) throw new Error('Failed to update notifications');
  return res.json();
};