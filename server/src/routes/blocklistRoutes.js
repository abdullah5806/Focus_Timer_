import { Router } from 'express';
import {
  getBlocklist,
  addDomain,
  toggleDomain,
  deleteDomain
} from '../controllers/blocklistController.js';

const router = Router();

router.get('/', getBlocklist);
router.post('/', addDomain);
router.patch('/:id/toggle', toggleDomain);
router.delete('/:id', deleteDomain);

export default router;
