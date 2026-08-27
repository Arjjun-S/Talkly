import { useState, useEffect, useCallback, useRef } from 'react';
import { ConversationTurn, ConversationState, AppPhase, TutorResponse } from '../types/conversation';
import { AvatarState } from '../types/avatar';
import { useBrowserTTS } from './useBrowserTTS';
import { useAudioRecorder } from './useAudioRecorder';
import { useSpeechToText } from './useSpeechToText';
import { generateTutorResponseApi } from '../services/api';
import { INITIAL_TUTOR_GREETING, INITIAL_TUTOR_QUESTION } from '../data/tutorConfig';

export function useTutorConversation() {
  const [conversation, setConversation] = useState<ConversationTurn[]>([]);
  const [currentState, setCurrentState] = useState<ConversationState>('idle');
  const [appPhase, setAppPhase] = useState<AppPhase>('video-call');
  const [avatarState, setAvatarState] = useState<AvatarState>('idle');
  const [activePrompt, setActivePrompt] = useState<string>('');
  const [sessionDuration, setSessionDuration] = useState<number>(0);
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const { speak, stop: stopTTS, isSpeaking: isTTSSpeaking } = useBrowserTTS();
  const { isRecording, startRecording: startMic, stopRecording: stopMic, error: micError } = useAudioRecorder();
  const { transcribe, isTranscribing, interimTranscript, error: sttError } = useSpeechToText();

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isProcessingRef = useRef<boolean>(false);

  // Sync avatar state with TTS speaking status automatically
  useEffect(() => {
    if (isTTSSpeaking) {
      setAvatarState('speaking');
    } else if (currentState === 'speaking') {
      setAvatarState('idle');
      setCurrentState('idle');
    }
  }, [isTTSSpeaking, currentState]);

  // Session duration timer
  useEffect(() => {
    if (hasStarted && appPhase === 'video-call') {
      timerRef.current = setInterval(() => {
        setSessionDuration((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [hasStarted, appPhase]);

  // Start the initial tutor greeting sequence on mount / start
  const startConversation = useCallback(async () => {
    if (hasStarted || isProcessingRef.current) return;
    setHasStarted(true);
    setApiError(null);

    const greetingText = `${INITIAL_TUTOR_GREETING} ${INITIAL_TUTOR_QUESTION}`;
    setActivePrompt(INITIAL_TUTOR_QUESTION);

    const initialTurn: ConversationTurn = {
      id: 'turn-initial',
      speaker: 'tutor',
      text: INITIAL_TUTOR_QUESTION,
      timestamp: Date.now(),
    };

    setConversation([initialTurn]);

    setCurrentState('speaking');
    setAvatarState('speaking');
    try {
      console.log('[VOICE-10] Starting TTS for initial greeting');
      await speak(greetingText);
      console.log('[VOICE-11] TTS finished for initial greeting');
    } catch (e) {
      console.error('Initial greeting TTS failed:', e);
    } finally {
      setAvatarState('idle');
      setCurrentState('idle');
    }
  }, [hasStarted, speak]);

  // Start recording user microphone speech
  const handleStartRecording = useCallback(async () => {
    if (isProcessingRef.current || currentState === 'thinking' || currentState === 'speaking') {
      console.warn('[VOICE] Blocked start recording during processing state');
      return;
    }
    stopTTS(); // Stop any active speech
    setApiError(null);
    setCurrentState('listening');
    setAvatarState('listening');
    await startMic();
  }, [currentState, startMic, stopTTS]);

  // Stop recording user mic speech and process STT -> LLM -> TTS loop
  const handleStopRecording = useCallback(async () => {
    if (!isRecording || isProcessingRef.current) return;

    isProcessingRef.current = true;
    setCurrentState('thinking');
    setAvatarState('thinking');

    try {
      // 1. Audio recording stops & blob created
      const audioBlob = await stopMic();
      if (!audioBlob || audioBlob.size === 0) {
        console.warn('[VOICE-3] Recording produced empty audio blob. Stopping pipeline.');
        setCurrentState('idle');
        setAvatarState('idle');
        isProcessingRef.current = false;
        return;
      }

      // 2. Send audio to Local Whisper Speech-to-Text
      const userText = await transcribe(audioBlob);

      // STRICT RULE: If Whisper fails or returns empty transcript -> STOP! Do NOT call OpenRouter!
      if (!userText || !userText.trim()) {
        console.warn('[VOICE-7] Empty transcript returned from local Whisper. Stopping pipeline without calling OpenRouter.');
        setCurrentState('idle');
        setAvatarState('idle');
        isProcessingRef.current = false;
        return;
      }

      console.log(`[VOICE-7] Transcript received: "${userText}"`);

      // 3. Append user message turn
      const userTurn: ConversationTurn = {
        id: `turn-user-${Date.now()}`,
        speaker: 'user',
        text: userText,
        timestamp: Date.now(),
      };

      const updatedHistory = [...conversation, userTurn];
      setConversation(updatedHistory);

      // 4. Send raw transcript & history to OpenRouter LLM backend
      console.log(`[VOICE-8] Sending transcript to OpenRouter`);
      const tutorResponse: TutorResponse = await generateTutorResponseApi(updatedHistory);
      console.log(`[VOICE-9] OpenRouter response received`);

      const replyText = tutorResponse.reply;

      const tutorTurn: ConversationTurn = {
        id: `turn-tutor-${Date.now()}`,
        speaker: 'tutor',
        text: replyText,
        timestamp: Date.now(),
      };

      setConversation((prev) => [...prev, tutorTurn]);
      setActivePrompt(replyText);

      // 5. Speak response via Browser Web Speech API and animate SVG Avatar
      setCurrentState('speaking');
      setAvatarState('speaking');
      console.log(`[VOICE-10] Starting TTS`);
      await speak(replyText);
      console.log(`[VOICE-11] TTS finished`);
    } catch (err: any) {
      console.error('[Voice Pipeline Error]:', err);
      setApiError(err?.message || "I'm having trouble connecting right now. Please try again.");
    } finally {
      setAvatarState('idle');
      setCurrentState('idle');
      isProcessingRef.current = false;
    }
  }, [isRecording, stopMic, transcribe, conversation, speak]);

  // End conversation session and switch to review view
  const endConversation = useCallback(() => {
    stopTTS();
    stopMic();
    if (timerRef.current) clearInterval(timerRef.current);
    setCurrentState('review');
    setAvatarState('idle');
    setAppPhase('review');
    isProcessingRef.current = false;
  }, [stopTTS, stopMic]);

  // Reset conversation to try again
  const resetConversation = useCallback(() => {
    stopTTS();
    stopMic();
    setConversation([]);
    setCurrentState('idle');
    setAvatarState('idle');
    setAppPhase('video-call');
    setSessionDuration(0);
    setHasStarted(false);
    setApiError(null);
    isProcessingRef.current = false;
  }, [stopTTS, stopMic]);

  return {
    conversation,
    currentState,
    appPhase,
    avatarState,
    activePrompt,
    sessionDuration,
    hasStarted,
    isRecording,
    isTranscribing,
    interimTranscript,
    micError,
    sttError,
    apiError,
    startConversation,
    startRecording: handleStartRecording,
    stopRecording: handleStopRecording,
    endConversation,
    resetConversation,
  };
}
