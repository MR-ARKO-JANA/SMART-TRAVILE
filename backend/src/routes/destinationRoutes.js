import express from 'express';
import { getDestinations, getDestinationPhoto, searchDestination } from '../controllers/destinationController.js';

const router = express.Router();

router.get('/', getDestinations);
router.get('/photo', getDestinationPhoto);
router.get('/search', searchDestination);

export default router;
