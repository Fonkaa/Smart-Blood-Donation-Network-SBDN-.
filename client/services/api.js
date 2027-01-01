import axios from 'axios';

const normalizeApiUrl = (url) => {
  const trimmed = String(url || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

// Automatically use local backend for development and VITE_API_URL / Render for production
const getBaseUrl = () => {
  if (import.meta.env.DEV) {
    return normalizeApiUrl(import.meta.env.VITE_LOCAL_API_URL) || 'http://localhost:5001/api';
  }
  return normalizeApiUrl(import.meta.env.VITE_API_URL) || 'https://blood-donation-ztka.onrender.com/api';
};

const API = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically attach JWT token to headers if available, but skip public auth routes
API.interceptors.request.use((req) => {
  const publicRoutes = ['/auth/login', '/auth/register', '/auth/forgot-password', '/auth/verify-otp'];
  const isPublic = publicRoutes.some(route => req.url?.includes(route));

  if (!isPublic) {
    const token = localStorage.getItem('token');
    if (token) {
      req.headers.Authorization = `Bearer ${token}`;
    }
  }
  
  return req;
}, (error) => {
  return Promise.reject(error);
});

export default API;