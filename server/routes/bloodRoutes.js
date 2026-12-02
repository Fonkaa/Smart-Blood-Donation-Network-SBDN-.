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

// Routes
router.post('/request', verifyToken, createRequest);
router.get('/requests', verifyToken, getActiveRequests);
router.get('/hospital-requests', verifyToken, getHospitalRequests);
router.post('/respond/:requestId', verifyToken, respondToEmergency);
router.put('/complete/:appointmentId', verifyToken, completeDonation);
router.get('/search-donors', verifyToken, searchDonors);

export default router;