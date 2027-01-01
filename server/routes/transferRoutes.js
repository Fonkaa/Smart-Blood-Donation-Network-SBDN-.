import express from 'express';
import verifyToken from '../middleware/authMiddleware.js';
import { allowRoles, requireVerifiedHospital } from '../middleware/roleMiddleware.js';
import {
  getNetworkInventory,
  requestStockTransfer,
  getHospitalTransfers,
  updateTransferStatus,
} from '../controllers/transferController.js';

const router = express.Router();

router.get('/network-inventory', verifyToken, allowRoles('hospital'), getNetworkInventory);
router.post('/request', verifyToken, allowRoles('hospital'), requireVerifiedHospital, requestStockTransfer);
router.get('/', verifyToken, allowRoles('hospital'), getHospitalTransfers);
router.put('/:transferId', verifyToken, allowRoles('hospital'), requireVerifiedHospital, updateTransferStatus);

export default router;