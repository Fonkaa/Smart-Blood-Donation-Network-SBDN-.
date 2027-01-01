import express from 'express';
import { getSystemReport } from '../controllers/reportController.js';
import verifyToken from '../middleware/authMiddleware.js';
import { allowRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.get('/system-report', verifyToken, allowRoles('admin'), getSystemReport);

export default router;