import { Request, Response } from 'express';
import { DeepgramService } from '../services/deepgram.service';

const deepgramService = new DeepgramService();

export async function transcribeSpeechHandler(req: Request, res: Response) {
  try {
    console.log('[VOICE-5] Deepgram request received by backend');

    if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
      console.warn('[VOICE-5] No valid audio file payload received');
      return res.status(400).json({
        success: false,
        error: 'No audio file provided in request or audio buffer is empty',
      });
    }

    const transcript = await deepgramService.transcribeAudio(
      req.file.buffer,
      req.file.mimetype
    );

    console.log(`[VOICE-8] Final transcript received: "${transcript}"`);
    return res.json({
      success: true,
      transcript,
    });
  } catch (error: any) {
    console.error('Speech transcription controller error:', error?.message || error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Unable to transcribe audio recording. Please try speaking again.',
    });
  }
}
