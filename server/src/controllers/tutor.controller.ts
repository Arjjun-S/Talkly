import { Request, Response } from 'express';
import { OpenRouterService } from '../services/openrouter.service';
import { ConversationTurn } from '../types/tutor.types';

const openRouterService = new OpenRouterService();

export async function respondTutorHandler(req: Request, res: Response) {
  try {
    const { conversation } = req.body as { conversation: ConversationTurn[] };

    if (!conversation || !Array.isArray(conversation)) {
      return res.status(400).json({ error: 'Invalid or missing conversation history' });
    }

    const tutorResponse = await openRouterService.generateTutorResponse(conversation);

    return res.json(tutorResponse);
  } catch (error: any) {
    console.error('Tutor response error:', error);
    return res.status(500).json({
      error: error.message || 'Failed to generate tutor response',
    });
  }
}
