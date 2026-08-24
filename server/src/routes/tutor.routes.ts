import { Router } from 'express';
import { respondTutorHandler, saveAlignmentHandler } from '../controllers/tutor.controller';

const router = Router();

router.post('/respond', respondTutorHandler);
router.post('/alignment', saveAlignmentHandler);

export default router;
