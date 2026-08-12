import { createClient } from '@deepgram/sdk';

export class DeepgramService {
  private getApiKey(): string {
    return process.env.DEEPGRAM_API_KEY || '';
  }

  async transcribeAudio(buffer: Buffer, mimetype: string): Promise<string> {
    const apiKey = this.getApiKey();
    if (!apiKey || apiKey === 'your_deepgram_api_key_here') {
      console.warn('[Deepgram] DEEPGRAM_API_KEY is not configured in backend environment.');
      throw new Error('Deepgram API key is missing. Please set DEEPGRAM_API_KEY in server environment.');
    }

    try {
      console.log(`[VOICE-6] Sending audio to Deepgram API (bytes: ${buffer.length}, mimetype: ${mimetype})`);
      const deepgram = createClient(apiKey);
      const { result, error } = await deepgram.listen.prerecorded.transcribeFile(
        buffer,
        {
          model: 'nova-2',
          language: 'en-US',
          smart_format: true,
          punctuate: true,
          mimetype: mimetype || 'audio/webm',
        }
      );

      if (error) {
        console.error('[Deepgram SDK Error]:', error);
        throw new Error(`Deepgram transcription error: ${error.message}`);
      }

      console.log('[VOICE-7] Deepgram response received');
      const transcript =
        result?.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';

      return transcript.trim();
    } catch (err: any) {
      console.error('[Deepgram Service Exception]:', err?.message || err);
      throw err;
    }
  }
}
