import { Request, Response } from 'express';
import { OpenRouterService } from '../services/openrouter.service';
import { ConversationTurn } from '../types/tutor.types';
import fs from 'fs';
import path from 'path';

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

export async function saveAlignmentHandler(req: Request, res: Response) {
  try {
    const configData = req.body;
    if (!configData || typeof configData !== 'object') {
      return res.status(400).json({ error: 'Invalid alignment JSON configuration payload' });
    }

    const configFilePath = path.resolve(__dirname, '../../../client/src/config/characterAlignment.json');
    fs.writeFileSync(configFilePath, JSON.stringify(configData, null, 2), 'utf-8');

    console.log('[Server] Saved character alignment configuration to client/src/config/characterAlignment.json');
    return res.json({ success: true, message: 'Alignment configuration saved to file' });
  } catch (error: any) {
    console.error('Save alignment error:', error);
    return res.status(500).json({ error: error.message || 'Failed to save alignment configuration' });
  }
}
