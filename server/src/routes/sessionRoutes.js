import { Router } from 'express';
import {
  completeSession,
  abortSession,
  getSessionHistory,
  getAnalytics
} from '../controllers/sessionController.js';

const router = Router();

router.post('/complete', completeSession);
router.post('/abort', abortSession);
router.get('/history', getSessionHistory);
router.get('/analytics', getAnalytics);

export default router;
