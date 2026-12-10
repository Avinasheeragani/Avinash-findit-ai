import { Router } from 'express';
import { z } from 'zod';
import {
  claimAdmin,
  demoLogin,
  getAdminBootstrapStatus,
  getMe,
  login,
  logout,
  register,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validationMiddleware.js';

const router = Router();

const registerSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(128),
  role: z.enum(['user', 'finder']).optional(),
  department: z.string().max(100).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const claimAdminSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).max(128),
});

router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.get('/me', requireAuth, getMe);
router.post('/logout', requireAuth, logout);
router.get('/bootstrap-status', getAdminBootstrapStatus);
router.post('/claim-admin', validateBody(claimAdminSchema), claimAdmin);
router.post('/demo-session', demoLogin);

export default router;
