// api/index.js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import authRoutes from '../routes/authRoutes.js';
import bloodRoutes from '../routes/bloodRoutes.js';
import adminRoutes from '../routes/adminRoutes.js';
import reportRoutes from '../routes/reportRoutes.js';
import donorRoutes from '../routes/donorRoutes.js';
import notificationRoutes from '../routes/notificationRoutes.js';
import inventoryRoutes from '../routes/inventoryRoutes.js';
import transferRoutes from '../routes/transferRoutes.js';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Routes mounting
app.use('/api/notifications', notificationRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/blood', bloodRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/donor', donorRoutes);
app.use('/api/hospital', inventoryRoutes);
app.use('/api/transfers', transferRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Smart Blood Donation API is running on Vercel!' });
});

// Export the Express API for Vercel serverless functions
export default app;