import express from 'express';
import { getDestinations, searchDestination } from '../controllers/destinationController.js';

const router = express.Router();

router.get('/', getDestinations);
router.get('/search', searchDestination);

export default router;
