import { Request, Response } from 'express';
import { WhisperService } from '../services/whisper.service';

const whisperService = new WhisperService();

export async function transcribeSpeechHandler(req: Request, res: Response) {
  try {
    console.log('[VOICE-4] Audio payload received by backend for local Whisper transcription');

    if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
      console.warn('[VOICE-4] Audio payload is missing or buffer is empty');
      return res.status(400).json({
        success: false,
        error: 'No audio file provided in request or audio buffer is empty',
      });
    }

    const result = await whisperService.transcribe(req.file.buffer, req.file.mimetype);

    if (!result.success) {
      console.error('[VOICE-5] Local Whisper transcription failed:', result.error);
      return res.status(500).json({
        success: false,
        error: 'Unable to transcribe audio recording locally.',
      });
    }

    const transcript = result.transcript || '';
    console.log(`[VOICE-7] Transcript received: "${transcript}"`);

    return res.json({
      success: true,
      transcript,
    });
  } catch (error: any) {
    console.error('[Speech Controller Error]:', error?.message || error);
    return res.status(500).json({
      success: false,
      error: 'Unable to transcribe audio recording. Please try speaking again.',
    });
  }
}
