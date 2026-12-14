import axiosInstance from './axiosInstance';

/**
 * Register User (Buyer / Tenant)
 * Endpoint: POST /userauth/register
 */
export const registerUserApi = async (formData) => {
  try {
    const response = await axiosInstance.post('/userauth/register', formData);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Register Agent (Agent / Developer)
 * Endpoint: POST /agentauth/register
 */
export const registerAgentApi = async (formData) => {
  try {
    const response = await axiosInstance.post('/agentauth/register', formData);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Login User (Buyer / Tenant)
 */
export const loginUserApi = async (credentials) => {
  try {
    const response = await axiosInstance.post('/userauth/login', credentials);
    const token = response.data?.token || response.data?.accessToken;
    const userObj = response.data?.user || response.data?.data?.user || {};

    // Guarantee 'role' exists on the account object
    const account = {
      ...userObj,
      role: userObj.role || 'USER',
    };

    if (token) {
      localStorage.setItem('asamariahome_token', token);
      localStorage.setItem('user', JSON.stringify(account));
    }
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Login Agent (Agent / Developer)
 */
export const loginAgentApi = async (credentials) => {
  try {
    const response = await axiosInstance.post('/agentauth/login', credentials);
    const token = response.data?.token || response.data?.accessToken;
    const agentObj = response.data?.agent || response.data?.data?.agent || {};

    // Guarantee 'role: AGENT' is attached so authorization middleware passes
    const account = {
      ...agentObj,
      role: agentObj.role || 'AGENT',
    };

    if (token) {
      localStorage.setItem('asamariahome_token', token);
      localStorage.setItem('user', JSON.stringify(account));
    }
    return response.data;
  } catch (error) {
    throw error;
  }
};