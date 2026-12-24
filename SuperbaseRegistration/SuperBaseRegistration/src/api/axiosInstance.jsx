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
      localStorage.getItem('superbiz_token') ||
      localStorage.getItem('superbase_token') ||
      localStorage.getItem('asamaria_partner_auth_token') ||
      localStorage.getItem('legal_token') ||
      localStorage.getItem('asamariahome_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('staff_token') ||
      localStorage.getItem('admin_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Auto-logout & redirect on 401 (15m expired/invalid token)
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      [
        'superbiz_token',
        'superbase_token',
        'asamaria_partner_auth_token',
        'legal_token',
        'asamariahome_token',
        'token',
        'staff_token',
        'admin_token',
        'user',
        'admin_user',
      ].forEach((key) => localStorage.removeItem(key));

      if (window.location.pathname !== '/') {
        window.location.replace('/?expired=true');
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;