import { useState, useCallback, useRef } from 'react';
import { defaultTTSProvider, TTSProvider } from '../services/tts';

export function useBrowserTTS(customProvider?: TTSProvider) {
  const providerRef = useRef<TTSProvider>(customProvider || defaultTTSProvider);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const speak = useCallback(async (text: string) => {
    setIsSpeaking(true);
    console.log(`[VOICE-11] Starting browser TTS: "${text.substring(0, 40)}..."`);
    try {
      await providerRef.current.speak(text);
      console.log('[VOICE-12] TTS finished');
    } catch (e) {
      console.error('[BrowserTTS Error]:', e);
    } finally {
      setIsSpeaking(false);
    }
  }, []);

  const stop = useCallback(() => {
    providerRef.current.stop();
    setIsSpeaking(false);
  }, []);

  return {
    speak,
    stop,
    isSpeaking,
  };
}
