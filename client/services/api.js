import axios from 'axios';

const API = axios.create({
  baseURL: 'https://blood-donation-ztka.onrender.com/api',
  
});

// Automatically attach JWT token to headers if available
API.interceptors.request.use((req) => {
  const token = localStorage.getItem('token');
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

export default API;