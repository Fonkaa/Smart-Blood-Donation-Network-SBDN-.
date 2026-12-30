import express from 'express';
import { getInventory, updateInventory, scheduleAppointment,getAppointments, 
  updateAppointmentStatus,completeDonation } from '../controllers/inventoryController.js';
import verifyToken from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/inventory', verifyToken, getInventory);
router.post('/inventory', verifyToken, updateInventory);
router.post('/appointment', verifyToken, scheduleAppointment);
router.get('/appointments', verifyToken, getAppointments
);
router.put('/appointment/:appointmentId/complete', verifyToken, completeDonation);
router.put('/appointment/:appointmentId', verifyToken, updateAppointmentStatus);
export default router;