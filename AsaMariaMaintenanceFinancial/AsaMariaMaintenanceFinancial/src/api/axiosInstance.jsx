import axios from 'axios';
import { BASE_URL } from './config';

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Retrieve token & role safely from storage
axiosInstance.interceptors.request.use(
  (config) => {
    let token =
      localStorage.getItem('asamaria_partner_auth_token') ||
      localStorage.getItem('superbase_token') ||
      localStorage.getItem('asamariahome_token') ||
      localStorage.getItem('token');

    let userRole = null;

    // Retrieve user object fallback
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        if (!token) {
          token = parsedUser.token || parsedUser.accessToken;
        }
        userRole = parsedUser.role || parsedUser.userType;
      } catch (e) {
        // ignore JSON parse error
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

// Response Interceptor: Auto-logout & redirect on 401 (15m expired/invalid token)
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('asamaria_partner_auth_token');
      localStorage.removeItem('superbase_token');
      localStorage.removeItem('asamariahome_token');
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      const publicPaths = ['/', '/auth'];
      if (!publicPaths.includes(window.location.pathname)) {
        window.location.replace('/auth?expired=true');
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;