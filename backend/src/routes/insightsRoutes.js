import express from 'express';
import { getInsights, getCommunityTravelers } from '../controllers/insightsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getInsights);
router.get('/community', getCommunityTravelers);

export default router;
