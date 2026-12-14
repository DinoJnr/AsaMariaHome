import axios from 'axios';
import { BASE_URL } from './config';

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    let token =
      localStorage.getItem('asamaria_partner_auth_token') ||
      localStorage.getItem('constructionPartnerToken') ||
      localStorage.getItem('partnerToken') ||
      localStorage.getItem('superbase_token') ||
      localStorage.getItem('asamariahome_token') ||
      localStorage.getItem('token');

    let userRole = null;

    const storedUser =
      localStorage.getItem('asamaria_partner_user') ||
      localStorage.getItem('partnerUser') ||
      localStorage.getItem('user');

    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        if (!token) {
          token = parsedUser.token || parsedUser.accessToken;
        }
        userRole = parsedUser.role || parsedUser.userType;
      } catch (e) {
        // ignore parse error
      }
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (userRole) {
      config.headers['X-User-Role'] = userRole;
      config.headers['x-user-role'] = userRole;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only clear storage if explicitly unauthorized on an auth/profile check, not background data widgets
    const url = error.config?.url || '';
    if (error.response && error.response.status === 401 && url.includes('/login')) {
      localStorage.removeItem('asamaria_partner_auth_token');
      localStorage.removeItem('constructionPartnerToken');
      localStorage.removeItem('partnerToken');
      localStorage.removeItem('superbase_token');
      localStorage.removeItem('asamariahome_token');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;