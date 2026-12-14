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

export default axiosInstance;