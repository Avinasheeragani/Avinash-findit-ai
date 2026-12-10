import { Router } from 'express';
import {
  approveVerification,
  getAdminAnalytics,
  getAdminDashboard,
  getAdminMatches,
  getAdminReports,
  getAdminUsers,
  getAdminVerifications,
  rejectVerification,
} from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/reports', getAdminReports);
router.get('/matches', getAdminMatches);
router.get('/verifications', getAdminVerifications);
router.put('/verifications/:id/approve', approveVerification);
router.put('/verifications/:id/reject', rejectVerification);
router.get('/users', getAdminUsers);
router.get('/analytics', getAdminAnalytics);

export default router;
