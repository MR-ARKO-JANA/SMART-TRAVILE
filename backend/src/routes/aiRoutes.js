import express from 'express';
import { processVoiceCommand } from '../controllers/aiController.js';

const router = express.Router();

router.post('/voice-command', processVoiceCommand);

export default router;
