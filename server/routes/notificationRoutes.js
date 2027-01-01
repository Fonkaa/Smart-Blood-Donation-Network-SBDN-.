import express from 'express';
import { getNotifications, markAsRead, broadcast100mAlert } from '../controllers/notificationController.js';
import verifyToken from '../middleware/authMiddleware.js';
import { allowRoles, requireVerifiedHospital } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.get('/', verifyToken, getNotifications);
router.put('/:id/read', verifyToken, markAsRead);
router.post('/broadcast-100m', verifyToken, allowRoles('hospital'), requireVerifiedHospital, broadcast100mAlert);

export default router;