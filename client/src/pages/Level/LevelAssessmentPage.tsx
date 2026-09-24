import React, { useEffect, useState } from 'react';
import { useAssessmentConversation } from '../../hooks/useAssessmentConversation';
import { TutorAvatar } from '../../components/Avatar/TutorAvatar';
import { ClassificationResult } from '../../components/Assessment/ClassificationResult';
import { AssessmentReview } from '../../components/Assessment/AssessmentReview';
import { Mic, MicOff, AlertCircle, ArrowLeft, Sparkles, Loader2 } from 'lucide-react';

interface LevelAssessmentPageProps {
  onNavigate: (path: string) => void;
}

export const LevelAssessmentPage: React.FC<LevelAssessmentPageProps> = ({ onNavigate }) => {
  // Extract session ID from URL search params if present
  const [initialSessionId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('session');
  });

  const {
    sessionId,
    questionNumber,
    flowState,
    avatarState,
    retryMessage,
    classification,
    messages,
    isListening,
    sttError,
    isLoadingSession,
    startAssessment,
    handleStartRecording,
    handleStopRecording,
    goToReview,
    goToResult,
  } = useAssessmentConversation(initialSessionId);

  // Auto-start assessment if new session
  useEffect(() => {
    if (!initialSessionId && flowState === 'INTRO') {
      startAssessment();
    }
  }, [initialSessionId, flowState, startAssessment]);

  // Loading state when rehydrating session from DB
  if (isLoadingSession) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-10 h-10 text-orange-500 animate-spin" />
        <p className="text-sm font-medium text-slate-300">Loading your conversation session...</p>
      </div>
    );
  }

  // 1. Final Conversation Review View with hoverable corrections
  if (flowState === 'REVIEW') {
    return (
      <div className="min-h-screen bg-[#f8f9fc] py-8 selection:bg-indigo-100">
        <AssessmentReview
          messages={messages}
          classification={classification}
          onBackToDashboard={() => onNavigate('/dashboard')}
          onShowResultCard={goToResult}
        />
      </div>
    );
  }

  // 2. CEFR Classification Result View
  if (flowState === 'RESULT' && classification) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 flex items-center justify-center p-4 selection:bg-indigo-500">
        <ClassificationResult
          classification={classification}
          onViewReview={goToReview}
          onBackToDashboard={() => onNavigate('/dashboard')}
        />
      </div>
    );
  }

  // 3. Classifying intermediate transition state
  if (flowState === 'CLASSIFYING') {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center space-y-6">
        <div className="relative">
          <div className="w-24 h-24 rounded-full border-4 border-orange-500/20 border-t-orange-500 animate-spin mx-auto" />
          <Sparkles className="w-8 h-8 text-amber-400 absolute inset-0 m-auto animate-pulse" />
        </div>
        <div className="space-y-2 max-w-sm">
          <h2 className="text-2xl font-black tracking-tight text-white">Analyzing Spoken English</h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Alex is evaluating your responses across all 10 questions to determine your CEFR level...
          </p>
        </div>
      </div>
    );
  }

  const activeError = retryMessage || sttError;
  const isMicDisabled = avatarState === 'speaking' || avatarState === 'thinking';

  // Minimal Status Text
  const getStatusText = () => {
    if (avatarState === 'speaking') return 'Alex is speaking...';
    if (avatarState === 'listening') return 'Listening...';
    if (avatarState === 'thinking') return 'Thinking...';
    return 'Tap to speak';
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 text-white flex flex-col justify-between selection:bg-orange-500/30 overflow-hidden">
      {/* Top Header Bar: Clean & Minimal */}
      <header className="w-full max-w-4xl mx-auto px-4 py-3 sm:py-4 flex items-center justify-between z-20 shrink-0">
        <button
          onClick={() => onNavigate('/dashboard')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-slate-300 hover:text-white text-xs font-semibold backdrop-blur-sm transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Exit</span>
        </button>

        {/* Minimal Progress Indicator */}
        <div className="px-3.5 py-1 rounded-full bg-slate-800/80 border border-slate-700/80 backdrop-blur-md shadow-inner text-xs font-mono font-bold text-slate-300">
          {questionNumber} / 10
        </div>
      </header>

      {/* Main Focus: Fixed-Position Substantially Enlarged Avatar */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 flex flex-col items-center justify-center relative z-10 my-auto">
        {/* Error / Retry Banner */}
        {activeError && (
          <div className="mb-3 w-full max-w-md bg-rose-950/80 border border-rose-500/60 text-rose-200 px-4 py-2.5 rounded-2xl flex items-center gap-2.5 text-xs shadow-lg animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <div className="flex-1 leading-snug">{activeError}</div>
          </div>
        )}

        {/* 
          Dominant Avatar Group:
          Occupies approximately 45-55% of screen height on mobile and 45-60% on desktop.
          Position stays strictly fixed across all states (idle, listening, thinking, speaking).
        */}
        <div className="relative w-full max-w-[420px] sm:max-w-[480px] md:max-w-[540px] h-[46vh] sm:h-[52vh] max-h-[520px] aspect-square flex items-center justify-center">
          <TutorAvatar avatarState={avatarState} />
        </div>
      </main>

      {/* Bottom Controls: Status, Microphone Button, and Minimal Progress */}
      <footer className="w-full max-w-md mx-auto px-4 pb-6 sm:pb-8 pt-2 flex flex-col items-center gap-3 relative z-20 shrink-0">
        {/* Minimal Status Label */}
        <div className="h-6 flex items-center justify-center">
          <p
            className={`text-xs font-medium tracking-wide transition-colors ${
              avatarState === 'listening'
                ? 'text-rose-400 font-semibold animate-pulse'
                : avatarState === 'speaking'
                ? 'text-orange-300'
                : avatarState === 'thinking'
                ? 'text-amber-300'
                : 'text-slate-400'
            }`}
          >
            {getStatusText()}
          </p>
        </div>

        {/* Large Accessible Microphone Button */}
        <div className="flex items-center justify-center">
          <button
            onClick={isListening ? handleStopRecording : handleStartRecording}
            disabled={isMicDisabled}
            aria-label={isListening ? 'Stop Speaking' : 'Start Speaking'}
            className={`relative w-20 h-20 sm:w-22 sm:h-22 rounded-full flex flex-col items-center justify-center transition-all duration-200 ${
              isListening
                ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-[0_0_35px_rgba(225,29,72,0.65)] animate-pulse scale-105'
                : isMicDisabled
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-60 border-2 border-slate-700'
                : 'bg-gradient-to-tr from-orange-500 via-amber-500 to-rose-500 text-white shadow-xl shadow-orange-500/30 hover:scale-105 active:scale-95 border-2 border-amber-300'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-8 h-8" />
                <span className="text-[10px] font-black uppercase mt-1 tracking-wider">Done</span>
              </>
            ) : (
              <>
                <Mic className="w-8 h-8 drop-shadow" />
                <span className="text-[10px] font-black uppercase mt-1 tracking-wider drop-shadow">
                  Speak
                </span>
              </>
            )}
          </button>
        </div>

        {/* Minimal Progress Indicator */}
        <span className="text-[11px] font-mono text-slate-500 font-medium">
          {questionNumber} / 10
        </span>
      </footer>
    </div>
  );
};
