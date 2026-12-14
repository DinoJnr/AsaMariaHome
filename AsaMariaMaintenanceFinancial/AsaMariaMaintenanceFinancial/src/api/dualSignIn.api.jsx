// src/api/dualSignIn.api.jsx
import axiosInstance from './axiosInstance';

export const dualPortalLoginApi = async (credentials) => {
  try {
    // Single endpoint for both Occupant (property_care) and Partner (financial_portal)
    const endpoint = '/superbase/access/staff-login';

    const cleanEmail = (credentials.email || '').trim();
    const cleanPassword = (credentials.password || '').trim();
    const portalId = credentials.portal === 'OCCUPANT' ? 'property_care' : 'financial_portal';

    const response = await axiosInstance.post(endpoint, {
      email: cleanEmail,
      companyEmail: cleanEmail,
      password: cleanPassword,
      portalId: portalId,
    });

    const token = response.data?.token || response.data?.accessToken;
    const userObj = response.data?.user || response.data?.admin || response.data;

    if (token) {
      localStorage.setItem('asamaria_partner_auth_token', token);
      localStorage.setItem('superbase_token', token);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userObj));
    }

    return response.data;
  } catch (error) {
    throw error;
  }
};