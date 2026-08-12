import { Router } from 'express';
import multer from 'multer';
import { transcribeSpeechHandler } from '../controllers/speech.controller';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB max file limit
});

router.post('/transcribe', upload.single('audio'), transcribeSpeechHandler);

export default router;
