import { useState, useCallback, useRef } from 'react';

type RecognitionResult = {
  isFinal: boolean;
  0: { transcript: string };
};

type RecognitionResultList = {
  length: number;
  [index: number]: RecognitionResult;
};

type RecognitionEvent = Event & {
  resultIndex: number;
  results: RecognitionResultList;
};

type RecognitionErrorEvent = Event & {
  error: string;
};

type SpeechRecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

const FILLER_TOKEN_PATTERN = /\b(?:uh[-\s]?huh|uhm+|u+h+|u+m+|e+r+|e+h+|a+h+|h+m+|m{2,})\b/gi;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;

  const browserWindow = window as Window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };

  return browserWindow.SpeechRecognition || browserWindow.webkitSpeechRecognition || null;
}

function getFillerKey(token: string): string {
  const normalized = token.toLowerCase().replace(/[^a-z]/g, '');
  if (/^u+h/.test(normalized)) return 'uh';
  if (/^u+m/.test(normalized) || /^u+hm/.test(normalized)) return 'um';
  if (/^h+m/.test(normalized)) return 'hmm';
  if (/^m+$/.test(normalized)) return 'mmm';
  if (/^e+r/.test(normalized)) return 'er';
  if (/^e+h/.test(normalized)) return 'eh';
  return 'ah';
}

function getFillerTokens(text: string): string[] {
  return [...text.matchAll(FILLER_TOKEN_PATTERN)].map((match) => match[0]);
}

function escapeForRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Browser recognition can show a hesitation in an interim result then remove it
// when it normalizes that same segment into a final result. Preserve every
// hesitation the browser actually detected instead of silently losing it.
function preserveDetectedFillers(finalSegment: string, interimSegment: string): string {
  const detectedFillers = getFillerTokens(interimSegment);
  if (!detectedFillers.length) return finalSegment.trim();

  let restoredSegment = finalSegment.trim();
  const finalFillerCounts = new Map<string, number>();
  for (const filler of getFillerTokens(restoredSegment)) {
    const fillerKey = getFillerKey(filler);
    finalFillerCounts.set(fillerKey, (finalFillerCounts.get(fillerKey) || 0) + 1);
  }

  for (const filler of [...detectedFillers].reverse()) {
    const fillerKey = getFillerKey(filler);
    const existingCount = finalFillerCounts.get(fillerKey) || 0;
    if (existingCount > 0) {
      finalFillerCounts.set(fillerKey, existingCount - 1);
      continue;
    }

    const fillerIndex = interimSegment.toLowerCase().indexOf(filler.toLowerCase());
    const afterFiller = interimSegment.slice(fillerIndex + filler.length);
    const beforeFiller = interimSegment.slice(0, fillerIndex);
    const followingWord = afterFiller.match(/[a-z]+/i)?.[0];
    const precedingWords = beforeFiller.match(/[a-z]+/gi);
    const precedingWord = precedingWords?.[precedingWords.length - 1];

    if (followingWord) {
      const followingWordPattern = new RegExp(`\\b${escapeForRegex(followingWord)}\\b`, 'i');
      if (followingWordPattern.test(restoredSegment)) {
        restoredSegment = restoredSegment.replace(followingWordPattern, `${filler} $&`);
        continue;
      }
    }

    if (precedingWord) {
      const precedingWordPattern = new RegExp(`\\b${escapeForRegex(precedingWord)}\\b`, 'i');
      if (precedingWordPattern.test(restoredSegment)) {
        restoredSegment = restoredSegment.replace(precedingWordPattern, `$& ${filler}`);
        continue;
      }
    }

    restoredSegment = `${restoredSegment} ${filler}`.trim();
  }

  return restoredSegment;
}

export function useSpeechToText() {
  const [isListening, setIsListening] = useState<boolean>(false);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const finalTranscriptRef = useRef<string>('');
  const interimSegmentsRef = useRef<Map<number, string>>(new Map());
  const resolveTranscriptRef = useRef<((transcript: string | null) => void) | null>(null);
  const isCancellingRef = useRef<boolean>(false);

  const finishRecognition = useCallback((transcript: string | null) => {
    recognitionRef.current = null;
    setIsListening(false);
    setInterimTranscript('');

    const resolve = resolveTranscriptRef.current;
    resolveTranscriptRef.current = null;
    resolve?.(transcript?.trim() || null);
  }, []);

  const startListening = useCallback(async (): Promise<boolean> => {
    const SpeechRecognition = getSpeechRecognitionConstructor();
    if (!SpeechRecognition) {
      setError('Speech recognition is not available in this browser. Please use a recent Chrome, Edge, or Safari browser.');
      return false;
    }

    setError(null);
    setInterimTranscript('');
    finalTranscriptRef.current = '';
    interimSegmentsRef.current.clear();
    isCancellingRef.current = false;

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        let interimText = '';

        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const result = event.results[index];
          if (result.isFinal) {
            const finalSegment = preserveDetectedFillers(
              result[0].transcript,
              interimSegmentsRef.current.get(index) || ''
            );
            finalTranscriptRef.current += `${finalSegment} `;
            interimSegmentsRef.current.delete(index);
          } else {
            const segment = result[0].transcript;
            interimSegmentsRef.current.set(index, segment);
            interimText += segment;
          }
        }

        setInterimTranscript(`${finalTranscriptRef.current}${interimText}`.trim());
      };

      recognition.onerror = (event) => {
        if (!isCancellingRef.current) {
          const messages: Record<string, string> = {
            'not-allowed': 'Please allow microphone and speech-recognition access to talk with your tutor.',
            'service-not-allowed': 'Speech recognition is blocked by your browser settings.',
            'audio-capture': 'No microphone was found on your device.',
            'no-speech': "I didn't catch that. Try speaking again.",
          };
          setError(messages[event.error] || "I couldn't hear that clearly. Let's try again.");
        }
      };

      recognition.onend = () => {
        const transcript = isCancellingRef.current ? null : finalTranscriptRef.current;
        finishRecognition(transcript);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
      console.log('[VOICE-1] Browser Web Speech recognition started');
      return true;
    } catch (err) {
      console.error('[useSpeechToText] Could not start browser speech recognition:', err);
      setError('Could not start speech recognition. Please check browser permissions and try again.');
      recognitionRef.current = null;
      return false;
    }
  }, [finishRecognition]);

  const stopListening = useCallback((): Promise<string | null> => {
    const recognition = recognitionRef.current;
    if (!recognition) return Promise.resolve(null);

    return new Promise((resolve) => {
      resolveTranscriptRef.current = resolve;
      recognition.stop();
      console.log('[VOICE-2] Browser Web Speech recognition stopped');
    });
  }, []);

  const cancelListening = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) return;

    isCancellingRef.current = true;
    resolveTranscriptRef.current?.(null);
    resolveTranscriptRef.current = null;
    recognition.abort();
    recognitionRef.current = null;
    setIsListening(false);
    setInterimTranscript('');
    interimSegmentsRef.current.clear();
  }, []);

  return {
    startListening,
    stopListening,
    cancelListening,
    isListening,
    isTranscribing: false,
    interimTranscript,
    error,
    setError,
  };
}
