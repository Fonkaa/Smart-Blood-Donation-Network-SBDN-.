import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://blood-donation-ztka.onrender.com/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically attach token if available, but skip public routes
API.interceptors.request.use((config) => {
  if (
    config.url.includes('/auth/login') || 
    config.url.includes('/auth/register') || 
    config.url.includes('/auth/forgot-password') || 
    config.url.includes('/auth/verify-otp')
  ) {
    return config;
  }

  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer `+token;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export default function myAPI() { return API; } // or export default API depending on your setup