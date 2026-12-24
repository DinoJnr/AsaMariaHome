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

// Response Interceptor: Auto-logout & redirect on 401 (expired/invalid token)
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      [
        'asamaria_partner_auth_token',
        'constructionPartnerToken',
        'partnerToken',
        'superbase_token',
        'asamariahome_token',
        'token',
        'asamaria_partner_user',
        'partnerUser',
        'user',
        'supabase_user',
      ].forEach((key) => localStorage.removeItem(key));

      const publicPaths = ['/', '/auth', '/forgot-password'];
      if (!publicPaths.includes(window.location.pathname)) {
        window.location.replace('/auth?expired=true');
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;