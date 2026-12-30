import express from 'express';
import {
  createRequest,
  getActiveRequests,
  getHospitalRequests,
  respondToEmergency,
  completeDonation,
  searchDonors,
} from '../controllers/bloodController.js';
import verifyToken from '../middleware/authMiddleware.js';

const router = express.Router();

// Lets a request through only for the listed account types (use after verifyToken).
const allowRoles = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ error: 'You are not allowed to do this.' });

// Routes
router.post('/request', verifyToken, allowRoles('hospital'), createRequest);
router.get('/requests', verifyToken, getActiveRequests);
router.get('/hospital-requests', verifyToken, allowRoles('hospital'), getHospitalRequests);
router.post('/respond/:requestId', verifyToken, allowRoles('donor'), respondToEmergency);
router.put('/complete/:appointmentId', verifyToken, allowRoles('hospital'), completeDonation);
router.get('/search-donors', verifyToken, allowRoles('hospital', 'admin'), searchDonors);

export default router;