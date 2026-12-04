import axios from 'axios';

const DEFAULT_PROD_API_URL = 'https://blood-donation-ztka.onrender.com/api';

const getBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/+$/, '');
  }
  if (import.meta.env.DEV) {
    return 'http://localhost:5000/api';
  }
  return DEFAULT_PROD_API_URL;
};

const API = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

API.interceptors.request.use(
  (req) => {
    const publicRoutes = ['/auth/login', '/auth/register', '/auth/forgot-password', '/auth/verify-otp'];
    const isPublic = publicRoutes.some((route) => req.url?.includes(route));

    if (!isPublic) {
      const token = localStorage.getItem('token');
      if (token) {
        req.headers.Authorization = `Bearer ${token}`;
      }
    }

    return req;
  },
  (error) => Promise.reject(error)
);

export default API;