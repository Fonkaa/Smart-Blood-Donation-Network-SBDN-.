import express from 'express';
import { 
  register, 
  login, 
  updateAvailability, 
  requestPasswordResetOTP, 
  verifyOTPAndResetPassword 
} from '../controllers/authController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.put('/availability', authMiddleware, updateAvailability);

// 👉 Added the missing OTP Password Reset routes
router.post('/forgot-password', requestPasswordResetOTP);
router.post('/verify-otp', verifyOTPAndResetPassword);


export default router;