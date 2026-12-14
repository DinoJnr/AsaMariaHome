// staffAuth.api.jsx
import axiosInstance from './axiosInstance';

export const loginStaffPortalApi = async (credentials) => {
  try {
    const emailVal = (credentials?.companyEmail || credentials?.email || '').trim().toLowerCase();
    const passwordVal = credentials?.password || '';

    if (!emailVal || !passwordVal) {
      throw new Error('Please enter both email and password.');
    }

    const payload = {
      email: emailVal,
      companyEmail: emailVal,
      password: passwordVal,
      portalId: credentials?.portalId || undefined,
    };

    const response = await axiosInstance.post('/superbase/access/staff-login', payload);
    const token = response.data?.token || response.data?.accessToken;
    const rawUserObj = response.data?.user || {};

    const userObj = {
      ...rawUserObj,
      name: rawUserObj.fullName || rawUserObj.name || 'Staff Member',
      role: (rawUserObj.role || 'STAFF').toUpperCase(),
      userType: (rawUserObj.role || 'STAFF').toUpperCase(),
    };

    if (token) {
      localStorage.setItem('superbase_token', token);
      localStorage.setItem('token', token);
      localStorage.setItem('staff_token', token);
      localStorage.setItem('user', JSON.stringify(userObj));
      localStorage.setItem('staff_user', JSON.stringify(userObj));
    }
    return response.data;
  } catch (error) {
    throw error;
  }
};