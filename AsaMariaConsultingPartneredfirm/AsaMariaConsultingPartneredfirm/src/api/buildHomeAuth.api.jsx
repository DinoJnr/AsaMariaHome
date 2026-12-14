import axiosInstance from './axiosInstance';

const normalizePartnerUser = (data) => {
  const raw = data?.user || data?.partner || data?.worker || data || {};
  return {
    ...raw,
    name:
      raw.companyName ||
      raw.name ||
      raw.fullName ||
      raw.contactPerson ||
      'Partner Contractor',
    email: raw.email || raw.companyEmail || '',
    role: raw.role || 'Partner Contractor',
  };
};

/**
 * BuildHome / Construction Partner Login
 * Endpoint: POST /construction-partner/login
 */
export const loginBuildHomeStaffApi = async (credentials) => {
  try {
    const cleanEmail = (credentials.email || credentials.companyEmail || '').trim();
    const response = await axiosInstance.post('/construction-partner/login', {
      email: cleanEmail,
      companyEmail: cleanEmail,
      password: (credentials.password || '').trim(),
      portalId: 'home_admin',
    });

    const token = response.data?.token || response.data?.accessToken;
    const userObj = normalizePartnerUser(response.data);

    if (token) {
      localStorage.setItem('asamaria_partner_auth_token', token);
      localStorage.setItem('superbase_token', token);
      localStorage.setItem('asamariahome_token', token);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userObj));
    }

    return {
      ...response.data,
      user: userObj,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Register Construction Partnered Firm
 * Endpoint: POST /construction-partner/register
 */
export const registerPartnerFirmApi = async (firmData) => {
  try {
    const response = await axiosInstance.post('/construction-partner/register', {
      companyName: firmData.companyName,
      contactPerson: firmData.contactPerson,
      phone: firmData.phone,
      regNumber: firmData.regNumber,
      email: (firmData.email || '').trim(),
      password: (firmData.password || '').trim(),
    });

    const token = response.data?.token || response.data?.accessToken;
    const userObj = normalizePartnerUser(response.data);

    if (token) {
      localStorage.setItem('asamaria_partner_auth_token', token);
      localStorage.setItem('superbase_token', token);
      localStorage.setItem('asamariahome_token', token);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userObj));
    }

    return {
      ...response.data,
      user: userObj,
    };
  } catch (error) {
    throw error;
  }
};