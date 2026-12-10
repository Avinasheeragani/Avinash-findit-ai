import { Router } from 'express';
import {
  getMatchById,
  getMatches,
  getMyMatches,
  runMatching,
} from '../controllers/matchingController.js';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/run', requireAuth, runMatching);
router.get('/', optionalAuth, getMatches);
router.get('/my-matches', requireAuth, getMyMatches);
router.get('/:id', optionalAuth, getMatchById);

export default router;
