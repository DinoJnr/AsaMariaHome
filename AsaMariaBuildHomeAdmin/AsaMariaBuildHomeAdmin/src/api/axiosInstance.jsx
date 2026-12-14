// axiosInstance.js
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
      localStorage.getItem('staff_token') ||
      localStorage.getItem('asamaria_partner_auth_token') ||
      localStorage.getItem('legal_token') ||
      localStorage.getItem('asamariahome_token') || 
      localStorage.getItem('token');
      
    let userRole = null;

    const storedUser = 
      localStorage.getItem('user') || 
      localStorage.getItem('staff_user') ||
      localStorage.getItem('legal_user') ||
      localStorage.getItem('admin_user');

    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        if (!token) {
          token = parsedUser.token || parsedUser.accessToken;
        }
        userRole = parsedUser.role || parsedUser.userType;
      } catch (e) {
        console.error('Error parsing stored user in axiosInstance:', e);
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

export default axiosInstance;