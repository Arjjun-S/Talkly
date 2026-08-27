import { useState, useCallback } from 'react';
import { transcribeAudioApi } from '../services/api';

export function useSpeechToText() {
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const transcribe = useCallback(async (audioBlob: Blob): Promise<string | null> => {
    if (!audioBlob || audioBlob.size < 50) {
      console.warn('[VOICE-4] Audio blob is empty or missing');
      setError("I didn't catch that. Try speaking again.");
      return null;
    }

    setIsTranscribing(true);
    setError(null);
    setInterimTranscript('Transcribing...');
    console.log('[VOICE-4] Sending audio to local Whisper STT');

    try {
      const transcript = await transcribeAudioApi(audioBlob);
      setInterimTranscript('');

      if (!transcript.trim()) {
        console.warn('[VOICE-7] Local Whisper returned empty transcript');
        setError("I didn't catch that. Try speaking again.");
        return null;
      }

      return transcript.trim();
    } catch (err: any) {
      console.error('[useSpeechToText Error]:', err);
      setError(err?.message || "I couldn't hear that clearly. Let's try again.");
      setInterimTranscript('');
      return null;
    } finally {
      setIsTranscribing(false);
    }
  }, []);

  return {
    transcribe,
    isTranscribing,
    interimTranscript,
    error,
    setError,
  };
}
