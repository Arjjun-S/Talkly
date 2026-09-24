import { useState, useEffect, useCallback, useRef } from 'react';
import { useBrowserTTS } from './useBrowserTTS';
import { useSpeechToText } from './useSpeechToText';
import {
  startAssessmentApi,
  respondAssessmentApi,
  getAssessmentSessionApi,
} from '../services/api';
import {
  AssessmentClassification,
  AssessmentMessage,
  FullSessionData,
} from '../types/assessment';
import { AvatarState } from '../types/avatar';

export type AssessmentFlowState =
  | 'INTRO'
  | 'SPEAKING'
  | 'LISTENING'
  | 'THINKING'
  | 'CLASSIFYING'
  | 'RESULT'
  | 'REVIEW';

export function useAssessmentConversation(initialSessionId?: string | null) {
  const [sessionId, setSessionId] = useState<string | null>(initialSessionId || null);
  const [questionNumber, setQuestionNumber] = useState<number>(1);
  const [currentQuestion, setCurrentQuestion] = useState<string>('');
  const [flowState, setFlowState] = useState<AssessmentFlowState>('INTRO');
  const [avatarState, setAvatarState] = useState<AvatarState>('idle');
  const [retryMessage, setRetryMessage] = useState<string | null>(null);
  const [classification, setClassification] = useState<AssessmentClassification | null>(null);
  const [messages, setMessages] = useState<AssessmentMessage[]>([]);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(Boolean(initialSessionId));

  const { speak, stop: stopTTS, isSpeaking: isTTSSpeaking } = useBrowserTTS();
  const {
    startListening,
    stopListening,
    cancelListening,
    isListening,
    interimTranscript,
    error: sttError,
  } = useSpeechToText();

  const isProcessingRef = useRef<boolean>(false);
  const sessionIdRef = useRef<string | null>(initialSessionId || null);
  const questionNumberRef = useRef<number>(1);
  const currentQuestionRef = useRef<string>('');

  sessionIdRef.current = sessionId;
  questionNumberRef.current = questionNumber;
  currentQuestionRef.current = currentQuestion;

  // Sync avatar speaking state with TTS
  useEffect(() => {
    if (isTTSSpeaking) {
      setAvatarState('speaking');
    } else if (avatarState === 'speaking') {
      setAvatarState('idle');
    }
  }, [isTTSSpeaking, avatarState]);

  // Load existing session on mount if initialSessionId is provided (Refresh safety)
  useEffect(() => {
    if (!initialSessionId) return;

    let isMounted = true;
    setIsLoadingSession(true);

    getAssessmentSessionApi(initialSessionId)
      .then((data: FullSessionData) => {
        if (!isMounted || !data) return;

        setSessionId(data.session.id);
        setMessages(data.messages || []);
        if (data.classification) {
          setClassification(data.classification);
          setFlowState('RESULT');
        } else if (data.session.status === 'completed') {
          setFlowState('RESULT');
        } else {
          // Resume in-progress session
          const userTurns = (data.messages || []).filter((m) => m.speaker === 'user').length;
          const currentQ = Math.min(10, userTurns + 1);
          setQuestionNumber(currentQ);
          const lastAiMsg = [...(data.messages || [])]
            .reverse()
            .find((m) => m.speaker === 'ai');
          setCurrentQuestion(lastAiMsg ? lastAiMsg.message : 'How was your day?');
          setFlowState('SPEAKING');
        }
      })
      .catch((err) => {
        console.error('[Assessment] Could not reload session:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingSession(false);
      });

    return () => {
      isMounted = false;
    };
  }, [initialSessionId]);

  // Start Level 1 Assessment with static Question 1 ("How was your day?")
  const startAssessment = useCallback(async () => {
    if (isProcessingRef.current) return;
    isProcessingRef.current = true;
    setRetryMessage(null);

    try {
      setFlowState('INTRO');
      const startData = await startAssessmentApi();
      setSessionId(startData.sessionId);
      setQuestionNumber(1);
      setCurrentQuestion(startData.initialQuestion);

      // Save initial turn to local state
      setMessages([
        {
          id: 'initial_q1',
          session_id: startData.sessionId,
          question_number: 1,
          speaker: 'ai',
          message: startData.initialQuestion,
          timestamp: new Date().toISOString(),
          processing_status: 'completed',
        },
      ]);

      // Update URL with session ID without reloading so page refresh keeps session
      if (typeof window !== 'undefined' && window.history?.replaceState) {
        const newUrl = `/dashboard/level/1?session=${startData.sessionId}`;
        window.history.replaceState({ sessionId: startData.sessionId }, '', newUrl);
      }

      // Alex speaks static Question 1 ("How was your day?")
      setFlowState('SPEAKING');
      setAvatarState('speaking');
      console.log('[Assessment] Speaking static Question 1:', startData.initialQuestion);
      await speak(startData.initialQuestion);
      setAvatarState('idle');
    } catch (err: any) {
      console.error('[Assessment Start Error]:', err);
      setRetryMessage('Could not start assessment session. Please check connection and try again.');
    } finally {
      isProcessingRef.current = false;
    }
  }, [speak]);

  // Start recording user's spoken answer
  const handleStartRecording = useCallback(async () => {
    if (isProcessingRef.current || isTTSSpeaking) {
      console.warn('[Assessment] Recording blocked: tutor is speaking or processing');
      return;
    }

    stopTTS();
    setRetryMessage(null);

    const started = await startListening();
    if (started) {
      setFlowState('LISTENING');
      setAvatarState('listening');
    }
  }, [isTTSSpeaking, startListening, stopTTS]);

  // Stop recording and process turn
  const handleStopRecording = useCallback(async () => {
    if (!isListening || isProcessingRef.current) return;

    isProcessingRef.current = true;
    setFlowState('THINKING');
    setAvatarState('thinking');

    try {
      // 1. Get raw transcript from browser speech-to-text
      const rawTranscript = await stopListening();

      // Rule: Empty transcript or failure -> DO NOT call LLM. Show retry state. Do not advance question.
      if (!rawTranscript || !rawTranscript.trim()) {
        console.warn('[Assessment] Empty transcript received. Stopping without calling LLM.');
        setRetryMessage("I couldn't hear that clearly. Please tap the microphone and try again.");
        setFlowState('SPEAKING');
        setAvatarState('idle');
        isProcessingRef.current = false;
        return;
      }

      console.log(`[Assessment] Turn ${questionNumberRef.current}/10 raw transcript: "${rawTranscript}"`);

      // 2. Call backend assessment endpoint with raw speech
      const currentQNum = questionNumberRef.current;
      const currentQText = currentQuestionRef.current;
      const curSessionId = sessionIdRef.current;

      if (!curSessionId) {
        throw new Error('Active session missing');
      }

      const result = await respondAssessmentApi({
        sessionId: curSessionId,
        questionNumber: currentQNum,
        rawTranscript: rawTranscript.trim(),
        currentQuestion: currentQText,
      });

      console.log(`[Assessment] Server response received for turn ${currentQNum}:`, result);

      // Add user and AI turns to local messages
      const userTurn: AssessmentMessage = {
        id: `user_q${currentQNum}_${Date.now()}`,
        session_id: curSessionId,
        question_number: currentQNum,
        speaker: 'user',
        message: rawTranscript.trim(),
        raw_transcript: rawTranscript.trim(),
        timestamp: new Date().toISOString(),
        processing_status: 'completed',
        feedback: result.feedback || [],
      };

      const aiTurn: AssessmentMessage = {
        id: `ai_q${currentQNum}_${Date.now()}`,
        session_id: curSessionId,
        question_number: currentQNum,
        speaker: 'ai',
        message: result.spoken_text,
        timestamp: new Date().toISOString(),
        processing_status: 'completed',
      };

      setMessages((prev) => [...prev, userTurn, aiTurn]);

      // 3. Strict Safeguard: ONLY finish when Question 10 has been answered!
      // Never allow early termination at Q6 or any question < 10.
      const isFinished = currentQNum >= 10;

      if (isFinished) {
        console.log('[Assessment] Question 10 completed! Tutor speaking closing remark...');
        setFlowState('SPEAKING');
        setAvatarState('speaking');
        await speak(result.spoken_text);
        setAvatarState('idle');

        // Transition to classification state
        setFlowState('CLASSIFYING');
        if (result.classification) {
          setClassification(result.classification);
          setFlowState('RESULT');
        } else {
          // Fetch final session data with classification
          const finalSession = await getAssessmentSessionApi(curSessionId);
          if (finalSession?.classification) {
            setClassification(finalSession.classification);
          }
          setFlowState('RESULT');
        }
      } else {
        // Questions 1 to 9: ALWAYS advance to the next question in the 1-10 sequence
        const nextQNum = Math.min(10, currentQNum + 1);
        setQuestionNumber(nextQNum);
        setCurrentQuestion(result.next_question);

        // Alex speaks short reaction + short next question
        setFlowState('SPEAKING');
        setAvatarState('speaking');
        console.log(`[Assessment] Tutor speaking response for turn ${currentQNum}, next is Q${nextQNum}`);
        await speak(result.spoken_text);
        setAvatarState('idle');
      }
    } catch (err: any) {
      console.error('[Assessment Turn Error]:', err);
      setRetryMessage(err?.message || "I'm having trouble connecting right now. Please try again.");
      setFlowState('SPEAKING');
      setAvatarState('idle');
    } finally {
      isProcessingRef.current = false;
    }
  }, [isListening, stopListening, speak]);

  const goToReview = useCallback(() => {
    setFlowState('REVIEW');
  }, []);

  const goToResult = useCallback(() => {
    setFlowState('RESULT');
  }, []);

  return {
    sessionId,
    questionNumber,
    currentQuestion,
    flowState,
    avatarState,
    retryMessage,
    classification,
    messages,
    isListening,
    interimTranscript,
    sttError,
    isLoadingSession,
    startAssessment,
    handleStartRecording,
    handleStopRecording,
    goToReview,
    goToResult,
  };
}
