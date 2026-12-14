import axiosInstance from './axiosInstance';

/**
 * Register Legal Counsel
 * Endpoint: POST /legal/register
 */
export const registerLegalApi = async (formData) => {
  try {
    const response = await axiosInstance.post('/legal/register', formData);
    const token = response.data?.token || response.data?.accessToken;
    const legalObj = response.data?.legal || response.data?.data || {};

    const account = {
      ...legalObj,
      role: legalObj.role || 'LEGAL',
    };

    if (token) {
      localStorage.setItem('legal_token', token);
      localStorage.setItem('asamaria_partner_auth_token', token);
      localStorage.setItem('legal_user', JSON.stringify(account));
      localStorage.setItem('user', JSON.stringify(account));
    }
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Register Workforce / Service Specialist
 * Endpoint: POST /workforce/register
 */
export const registerWorkforceApi = async (formData) => {
  try {
    const response = await axiosInstance.post('/workforce/register', formData);
    const token = response.data?.token || response.data?.accessToken;
    const workerObj = response.data?.worker || response.data?.data || {};

    const account = {
      ...workerObj,
      role: workerObj.role || 'SERVICE',
    };

    if (token) {
      localStorage.setItem('legal_token', token);
      localStorage.setItem('asamaria_partner_auth_token', token);
      localStorage.setItem('legal_user', JSON.stringify(account));
      localStorage.setItem('user', JSON.stringify(account));
    }
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Login Legal Counsel
 * Endpoint: POST /legal/login
 */
export const loginLegalApi = async (credentials) => {
  try {
    const response = await axiosInstance.post('/legal/login', credentials);
    const token = response.data?.token || response.data?.accessToken;
    const legalObj = response.data?.legal || response.data?.data || response.data?.user || {};

    const account = {
      ...legalObj,
      role: legalObj.role || 'LEGAL',
    };

    if (token) {
      localStorage.setItem('legal_token', token);
      localStorage.setItem('asamaria_partner_auth_token', token);
      localStorage.setItem('legal_user', JSON.stringify(account));
      localStorage.setItem('user', JSON.stringify(account));
    }
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Login Workforce Specialist
 * Endpoint: POST /workforce/login
 */
export const loginWorkforceApi = async (credentials) => {
  try {
    const response = await axiosInstance.post('/workforce/login', credentials);
    const token = response.data?.token || response.data?.accessToken;
    const workerObj = response.data?.worker || response.data?.data || response.data?.user || {};

    const account = {
      ...workerObj,
      role: workerObj.role || 'SERVICE',
    };

    if (token) {
      localStorage.setItem('legal_token', token);
      localStorage.setItem('asamaria_partner_auth_token', token);
      localStorage.setItem('legal_user', JSON.stringify(account));
      localStorage.setItem('user', JSON.stringify(account));
    }
    return response.data;
  } catch (error) {
    throw error;
  }
};