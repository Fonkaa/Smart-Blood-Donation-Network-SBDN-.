import { io } from 'socket.io-client';

// Use your Render backend URL in production, localhost for local dev
const SOCKET_URL = import.meta.env.VITE_API_URL 
  ? import.meta.env.VITE_API_URL.replace('/api', '') // Strips '/api' if included in the env variable
  : 'http://localhost:5000';

export const socket = io(SOCKET_URL, {
  transports: ['websocket', 'polling']
});