import express from 'express';
import verifyToken from '../middleware/authMiddleware.js';
import { 
  getNetworkInventory, 
  requestStockTransfer, 
  getHospitalTransfers, 
  updateTransferStatus 
} from '../controllers/transferController.js';

const router = express.Router();

router.get('/network-inventory', verifyToken, getNetworkInventory);
router.post('/request', verifyToken, requestStockTransfer);
router.get('/', verifyToken, getHospitalTransfers);
router.put('/:transferId', verifyToken, updateTransferStatus);

export default router;