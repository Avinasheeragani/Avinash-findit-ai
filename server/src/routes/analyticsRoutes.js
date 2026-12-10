import { Router } from 'express';
import {
  getAgentPerformance,
  getCategories,
  getLocations,
  getMatchingPerformance,
  getOverview,
  getRecoveriesStats,
} from '../controllers/analyticsController.js';

const router = Router();

router.get('/overview', getOverview);
router.get('/categories', getCategories);
router.get('/recoveries', getRecoveriesStats);
router.get('/locations', getLocations);
router.get('/matching-performance', getMatchingPerformance);
router.get('/agent-performance', getAgentPerformance);

export default router;
