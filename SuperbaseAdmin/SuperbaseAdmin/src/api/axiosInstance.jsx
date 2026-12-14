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
      localStorage.getItem('superbase_token') || 
      localStorage.getItem('asamaria_partner_auth_token') ||
      localStorage.getItem('legal_token') ||
      localStorage.getItem('token');
      
    let userRole = null;

    // Check user object in localStorage for fallback token and role
    const storedUser = localStorage.getItem('user') || localStorage.getItem('legal_user');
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
export default axiosInstance;