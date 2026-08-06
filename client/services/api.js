import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://blood-donation-ztka.onrender.com/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically attach JWT token to headers if available, but skip public auth routes
API.interceptors.request.use((req) => {
  const publicRoutes = ['/auth/login', '/auth/register', '/auth/forgot-password', '/auth/verify-otp'];
  
  // Check if the current request URL matches any public route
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