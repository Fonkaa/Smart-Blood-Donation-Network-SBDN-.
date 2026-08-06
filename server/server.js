import express from 'express';
import http from 'http'; // 👉 Import Node http module
import { Server } from 'socket.io'; // 👉 Import Socket.io Server
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { exec } from 'child_process';
import pool from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import bloodRoutes from './routes/bloodRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import donorRoutes from './routes/donorRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import transferRoutes from './routes/transferRoutes.js';
dotenv.config();

const app = express();
const server = http.createServer(app); // 👉 Wrap express app in http server

// 👉 Attach Socket.io with CORS enabled for your frontend
export const io = new Server(server, {
  cors: {
    origin: '*', // or your frontend url e.g. 'http://localhost:5173'
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

app.use(cors());
app.use(express.json());

// Socket.io Connection Handler
io.on('connection', (socket) => {
  console.log(`🔌 A client connected via WebSocket: ${socket.id}`);

  // Allow users to join a private room matching their user ID or role
  socket.on('join_room', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`👤 User joined private room: user_${userId}`);
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// Routes mounting
app.use('/api/notifications', notificationRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/blood', bloodRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/donor', donorRoutes);
app.use('/api/hospital', inventoryRoutes);
app.use('/api/transfers', transferRoutes);
// Seed admin and start server using `server.listen` instead of `app.listen`
const seedAdminAccount = async () => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@sbdn.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'AdminSecure2026!';
    const existingAdmin = await pool.query('SELECT * FROM users WHERE email = $1', [adminEmail]);
    
    if (existingAdmin.rows.length === 0) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(adminPassword, salt);
      await pool.query(
        `INSERT INTO users (name, email, password_hash, role, is_available) VALUES ($1, $2, $3, 'admin', TRUE)`,
        ['System Administrator', adminEmail, hashedPassword]
      );
      console.log(`🔒 Default Admin Account Created: ${adminEmail} / ${adminPassword}`);
    }
  } catch (err) {
    console.error('Error seeding admin account:', err);
  }
};

const PORT = process.env.PORT || 5000;

const startServer = () => {
  server.listen(PORT, () => {
    console.log(`🚀 Server with WebSockets running smoothly on port ${PORT}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`⚠️ Port ${PORT} is already in use. Clearing process...`);
      const killCommand = process.platform === 'win32' 
        ? `FOR /F "tokens=5" %a IN ('netstat -a -n -o ^| findstr :${PORT}') do taskkill /F /PID %a`
        : `npx kill-port ${PORT}`;
      exec(killCommand, () => {
        setTimeout(startServer, 1000);
      });
    }
  });
};

pool.query('SELECT NOW()')
  .then(() => {
    console.log('Connected to PostgreSQL Database successfully!');
    seedAdminAccount();
    startServer();
  })
  .catch(err => {
    console.error('Database connection failure:', err);
  });