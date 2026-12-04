import axios from 'axios';

// Automatically use localhost for development and Render for production
const getBaseUrl = () => {
  // Vite's DEV flag checks if you are running locally via npm run dev
  if (import.meta.env.DEV) {
    return 'http://localhost:5000/api';
  }
  return import.meta.env.VITE_API_URL || 'https://blood-donation-ztka.onrender.com/api';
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