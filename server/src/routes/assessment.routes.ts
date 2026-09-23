import { Router } from 'express';
import {
  startAssessmentHandler,
  respondAssessmentHandler,
  getSessionHandler,
} from '../controllers/assessment.controller';

const router = Router();

router.post('/start', startAssessmentHandler);
router.post('/respond', respondAssessmentHandler);
router.get('/session/:sessionId', getSessionHandler);

export default router;
