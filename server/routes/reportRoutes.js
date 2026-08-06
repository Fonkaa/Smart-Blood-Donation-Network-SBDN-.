import express from 'express';
import { getSystemReport } from '../controllers/reportController.js';
import verifyToken from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/system-report', verifyToken, getSystemReport);

export default router;