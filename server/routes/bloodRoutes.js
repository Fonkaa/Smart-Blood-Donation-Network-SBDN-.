import express from 'express';
import {
  createRequest,
  getActiveRequests,
  getHospitalRequests,
  respondToEmergency,
  completeDonation,
  fulfillRequest,
  searchDonors,
} from '../controllers/bloodController.js';
import verifyToken from '../middleware/authMiddleware.js';
import { allowRoles, requireVerifiedHospital } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Routes
router.post('/request', verifyToken, allowRoles('hospital'), requireVerifiedHospital, createRequest);
router.get('/requests', verifyToken, getActiveRequests);
router.get('/hospital-requests', verifyToken, allowRoles('hospital'), getHospitalRequests);
router.post('/respond/:requestId', verifyToken, allowRoles('donor'), respondToEmergency);
router.put('/request/:requestId/fulfill', verifyToken, allowRoles('hospital'), fulfillRequest);
router.put('/complete/:appointmentId', verifyToken, allowRoles('hospital'), completeDonation);
router.get('/search-donors', verifyToken, allowRoles('hospital', 'admin'), searchDonors);

export default router;