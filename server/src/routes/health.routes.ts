import { Router, Request, Response } from 'express';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'AI English Tutor Server',
  });
});

router.get('/providers', (_req: Request, res: Response) => {
  res.json({
    deepgramConfigured: Boolean(process.env.DEEPGRAM_API_KEY && process.env.DEEPGRAM_API_KEY !== 'your_deepgram_api_key_here'),
    openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY !== 'your_openrouter_api_key_here'),
    openrouterModel: process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-haiku',
  });
});

export default router;
