import express from 'express';
import { submitContactMessage } from '../controllers/contactController.js';

const router = express.Router();

// Public contact form endpoint (optionally links logged-in user via Bearer token)
router.post('/', submitContactMessage);

export default router;

