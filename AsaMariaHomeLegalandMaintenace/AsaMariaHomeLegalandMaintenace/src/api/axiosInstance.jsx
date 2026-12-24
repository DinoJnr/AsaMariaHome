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
    // Primary token keys checked in order (legal_token high priority)
    let token =
      localStorage.getItem('legal_token') ||
      localStorage.getItem('asamaria_partner_auth_token') ||
      localStorage.getItem('asamariahome_token') ||
      localStorage.getItem('token');

    let userRole = null;

    const storedUser = localStorage.getItem('user') || localStorage.getItem('legal_user');
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        if (!token) {
          token = parsedUser.token || parsedUser.accessToken;
        }
        userRole = parsedUser.role || parsedUser.userType;
      } catch (e) {
        // ignore parse errors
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
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Auto-logout & redirect on 401 (expired/invalid token)
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('legal_token');
      localStorage.removeItem('legal_user');
      localStorage.removeItem('asamaria_partner_auth_token');
      localStorage.removeItem('asamariahome_token');
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      const publicPaths = ['/', '/partner/login', '/partner/register', '/forgot-password'];
      if (!publicPaths.includes(window.location.pathname)) {
        window.location.replace('/partner/login?expired=true');
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;