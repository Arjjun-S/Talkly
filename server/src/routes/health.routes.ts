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
    sttProvider: 'Browser Web Speech API',
    sttConfigured: true,
    groqConfigured: Boolean((process.env.GROQ_API_KEY || process.env.GROQ_API) && (process.env.GROQ_API_KEY || process.env.GROQ_API) !== 'your_groq_api_key_here'),
    groqModel: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
    openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY !== 'your_openrouter_api_key_here'),
    openrouterModel: process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-haiku',
    llmProviderOrder: ['Groq', 'OpenRouter'],
  });
});

export default router;
