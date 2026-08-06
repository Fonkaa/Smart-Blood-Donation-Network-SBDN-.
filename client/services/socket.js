import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:5000'; 

export const socket = io(SOCKET_URL, {
  autoConnect: true,
  transports: ['polling', 'websocket'], // 👉 Forces polling first, then upgrades to websocket smoothly
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});