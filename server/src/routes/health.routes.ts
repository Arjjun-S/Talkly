import { Router, Request, Response } from 'express';
import { WhisperService } from '../services/whisper.service';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'AI English Tutor Server',
  });
});

router.get('/providers', (_req: Request, res: Response) => {
  const whisperService = new WhisperService();
  res.json({
    sttProvider: 'whisper.cpp tiny.en',
    whisperConfigured: whisperService.isAvailable(),
    openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY !== 'your_openrouter_api_key_here'),
    openrouterModel: process.env.OPENROUTER_MODEL || 'not set',
  });
});

export default router;
