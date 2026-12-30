import express from 'express';
import { 
  getAdminStats, 
  getAllUsers, 
  deleteUser, 
  updateHospitalVerification,
  getSystemAuditReport
} from '../controllers/adminController.js';
import verifyToken from '../middleware/authMiddleware.js';

const router = express.Router();

const verifyAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
  }
};

router.get('/stats', verifyToken, verifyAdmin, getAdminStats);
router.get('/users', verifyToken, verifyAdmin, getAllUsers);
router.delete('/users/:id', verifyToken, verifyAdmin, deleteUser);
router.put('/verify-hospital/:id', verifyToken, verifyAdmin, updateHospitalVerification);

// 👉 Added route for System Audit PDF Report
router.get('/reports/system-report', verifyToken, verifyAdmin, getSystemAuditReport);

export default router;