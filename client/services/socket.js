import { io } from 'socket.io-client';

const DEFAULT_PROD_SOCKET_URL = 'https://blood-donation-ztka.onrender.com';

const getSocketUrl = () => {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL.replace(/\/+$/, '');
  }
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '');
  }
  if (import.meta.env.DEV) {
    return 'http://localhost:5000';
  }
  return DEFAULT_PROD_SOCKET_URL;
};

export const socket = io(getSocketUrl(), {
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 10000,
});