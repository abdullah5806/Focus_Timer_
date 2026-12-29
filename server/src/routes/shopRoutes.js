import { Router } from 'express';
import {
  getShopItems,
  purchaseItem,
  getEquippedItems,
  toggleEquip,
  updateItemPosition
} from '../controllers/shopController.js';

const router = Router();

router.get('/items', getShopItems);
router.get('/equipped', getEquippedItems);
router.post('/purchase', purchaseItem);
router.post('/equip', toggleEquip);
router.put('/position', updateItemPosition);

export default router;
