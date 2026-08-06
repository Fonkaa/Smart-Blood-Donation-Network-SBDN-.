import express from 'express';
import verifyToken from '../middleware/authMiddleware.js'; // Adjust depending on your default/named import
import { getDonorProfileStats, getDonorLeaderboard } from '../controllers/donorController.js';

const router = express.Router();

// Existing donor routes...
router.get('/profile-stats', verifyToken, getDonorProfileStats);

// 👉 ADD THIS LEADERBOARD ROUTE:
router.get('/leaderboard', verifyToken, getDonorLeaderboard);

export default router;