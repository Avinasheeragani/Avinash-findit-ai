import { Router } from 'express';
import { z } from 'zod';
import {
  getPendingVerifications,
  getVerificationStatus,
  startVerification,
  submitVerification,
} from '../controllers/verificationController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validationMiddleware.js';

const router = Router();

const submitSchema = z.object({
  answers: z.record(z.string(), z.string().min(1)),
});

router.get('/pending', requireAuth, requireRole('admin'), getPendingVerifications);
router.post('/:matchId/start', requireAuth, startVerification);
router.post('/:matchId/submit', requireAuth, validateBody(submitSchema), submitVerification);
router.get('/:matchId/status', requireAuth, getVerificationStatus);

export default router;
