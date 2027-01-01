import express from 'express';
import {
  getInventory,
  updateInventory,
  scheduleAppointment,
  getAppointments,
  updateAppointmentStatus,
  completeDonation,
} from '../controllers/inventoryController.js';
import verifyToken from '../middleware/authMiddleware.js';
import { allowRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.get('/inventory', verifyToken, allowRoles('hospital'), getInventory);
router.post('/inventory', verifyToken, allowRoles('hospital'), updateInventory);
router.post('/appointment', verifyToken, allowRoles('hospital'), scheduleAppointment);
router.get('/appointments', verifyToken, allowRoles('hospital', 'donor'), getAppointments);
router.put('/appointment/:appointmentId/complete', verifyToken, allowRoles('hospital'), completeDonation);
router.put('/appointment/:appointmentId', verifyToken, allowRoles('hospital', 'donor'), updateAppointmentStatus);

export default router;