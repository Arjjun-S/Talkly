import { Router } from 'express';
import { respondTutorHandler } from '../controllers/tutor.controller';

const router = Router();

router.post('/respond', respondTutorHandler);

export default router;
