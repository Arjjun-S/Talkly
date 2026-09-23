import { Request, Response } from 'express';
import { assessmentService } from '../services/assessment.service';

export async function startAssessmentHandler(req: Request, res: Response) {
  try {
    const { userId } = req.body || {};
    const result = await assessmentService.startSession(userId);
    return res.json(result);
  } catch (error: any) {
    console.error('[Assessment Controller] Start error:', error);
    return res.status(500).json({ error: error.message || 'Failed to start assessment session' });
  }
}

export async function respondAssessmentHandler(req: Request, res: Response) {
  try {
    const { sessionId, questionNumber, rawTranscript, currentQuestion } = req.body;

    if (!sessionId) {
      return res.status(400).json({ error: 'Missing sessionId' });
    }

    if (typeof questionNumber !== 'number') {
      return res.status(400).json({ error: 'Invalid or missing questionNumber' });
    }

    if (!rawTranscript || typeof rawTranscript !== 'string' || !rawTranscript.trim()) {
      return res.status(400).json({ error: 'Empty transcript received. Please try speaking again.' });
    }

    const result = await assessmentService.processTurn({
      sessionId,
      questionNumber,
      rawTranscript: rawTranscript.trim(),
      currentQuestion: currentQuestion || '',
    });

    return res.json(result);
  } catch (error: any) {
    console.error('[Assessment Controller] Respond error:', error);
    return res.status(500).json({ error: error.message || 'Failed to process assessment turn' });
  }
}

export async function getSessionHandler(req: Request, res: Response) {
  try {
    const { sessionId } = req.params;
    if (!sessionId) {
      return res.status(400).json({ error: 'Missing sessionId parameter' });
    }

    const sessionData = assessmentService.getSession(sessionId);
    if (!sessionData) {
      return res.status(404).json({ error: 'Assessment session not found' });
    }

    return res.json(sessionData);
  } catch (error: any) {
    console.error('[Assessment Controller] Get session error:', error);
    return res.status(500).json({ error: error.message || 'Failed to retrieve assessment session' });
  }
}
