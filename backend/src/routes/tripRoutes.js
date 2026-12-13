import express from 'express';
import { getTrips, getTripById, createTrip, updateTrip, deleteTrip, generateAiPlan } from '../controllers/tripController.js';
import { exploreRoute } from '../controllers/routeController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/explore-route', exploreRoute);
router.post('/ai-plan', protect, generateAiPlan);

router.route('/')
  .get(protect, getTrips)
  .post(protect, createTrip);

router.route('/:id')
  .get(protect, getTripById)
  .put(protect, updateTrip)
  .delete(protect, deleteTrip);

export default router;
