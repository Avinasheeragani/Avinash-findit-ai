import { Router } from 'express';
import { z } from 'zod';
import {
  completeRecovery,
  getRecoveries,
  getRecoveryById,
  requestRecovery,
  updateRecoveryStatus,
} from '../controllers/recoveryController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validationMiddleware.js';

const router = Router();

const requestRecoverySchema = z.object({
  handoverLocation: z.string().min(2).max(200).optional(),
  notes: z.string().max(1000).optional(),
});

const updateRecoveryStatusSchema = z.object({
  recoveryStatus: z
    .enum([
      'Report Submitted',
      'AI Investigation Active',
      'Potential Match Found',
      'Ownership Verification',
      'Administrator Review',
      'Recovery Approved',
      'Item Returned',
    ])
    .optional(),
  handoverLocation: z.string().min(2).max(200).optional(),
  approvalStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
  notes: z.string().max(1000).optional(),
});

const completeRecoverySchema = z.object({
  notes: z.string().max(1000).optional(),
});

router.post('/:matchId/request', requireAuth, validateBody(requestRecoverySchema), requestRecovery);
router.get('/', requireAuth, getRecoveries);
router.get('/:id', requireAuth, getRecoveryById);
router.put(
  '/:id/status',
  requireAuth,
  requireRole('admin'),
  validateBody(updateRecoveryStatusSchema),
  updateRecoveryStatus
);
router.post(
  '/:id/complete',
  requireAuth,
  requireRole('admin'),
  validateBody(completeRecoverySchema),
  completeRecovery
);

export default router;
