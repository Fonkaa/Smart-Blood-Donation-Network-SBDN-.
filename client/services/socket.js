import { io } from 'socket.io-client';

// Use local backend in development and VITE_SOCKET_URL / VITE_API_URL / Render in production
const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.DEV
    ? 'http://localhost:5001'
    : import.meta.env.VITE_API_URL
      ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '').replace(/\/+$/, '')
      : 'https://blood-donation-ztka.onrender.com');

export const socket = io(SOCKET_URL, {
  transports: ['websocket', 'polling']
});