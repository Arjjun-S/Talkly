import React, { useEffect, useState } from 'react';
import { useAssessmentConversation } from '../../hooks/useAssessmentConversation';
import { TutorAvatar } from '../../components/Avatar/TutorAvatar';
import { ClassificationResult } from '../../components/Assessment/ClassificationResult';
import { AssessmentReview } from '../../components/Assessment/AssessmentReview';
import { Mic, MicOff, AlertCircle, ArrowLeft, Sparkles, Volume2, Loader2 } from 'lucide-react';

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
    interimTranscript,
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
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center gap-4">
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
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-indigo-950 flex items-center justify-center p-4 selection:bg-indigo-500">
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
            Alex is evaluating your grammar, vocabulary, fluency, and pronunciation across all 10 responses to determine your CEFR level...
          </p>
        </div>
      </div>
    );
  }

  const activeError = retryMessage || sttError;
  const isMicDisabled = avatarState === 'speaking' || avatarState === 'thinking';

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 text-white flex flex-col justify-between selection:bg-orange-500/30">
      {/* Top Header Bar */}
      <header className="w-full max-w-3xl mx-auto px-4 py-4 flex items-center justify-between z-20">
        <button
          onClick={() => onNavigate('/dashboard')}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-slate-300 hover:text-white text-xs font-semibold backdrop-blur-sm transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Exit to Map</span>
        </button>

        {/* Subtle Progress Indicator */}
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/80 backdrop-blur-md shadow-inner">
          <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
          <span className="text-xs font-bold text-slate-200 tracking-wide">
            Question {questionNumber} of 10
          </span>
        </div>

        {/* Level Tag */}
        <div className="text-right">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-orange-400 block">
            Level 1
          </span>
          <span className="text-xs font-semibold text-slate-300">Find Your Voice</span>
        </div>
      </header>

      {/* Main Focus: Fixed Position Large Avatar + Voice Visuals */}
      <main className="flex-1 w-full max-w-lg mx-auto px-4 flex flex-col items-center justify-center gap-6 relative z-10 my-auto">
        {/* Error / Retry Banner */}
        {activeError && (
          <div className="w-full max-w-md bg-rose-950/80 border border-rose-500/60 text-rose-200 px-4 py-3 rounded-2xl flex items-center gap-3 text-xs shadow-lg animate-in fade-in slide-in-from-top-2 duration-200">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            <div className="flex-1 leading-snug">{activeError}</div>
          </div>
        )}

        {/* Fixed Avatar Group Container (Visually Enlarged, Stays in Same Placement) */}
        <div className="relative w-full max-w-md aspect-square rounded-3xl bg-radial from-slate-800/80 to-slate-900/90 border border-slate-800/80 shadow-2xl flex flex-col items-center justify-center overflow-hidden p-6 sm:p-8">
          {/* Audio Wave / Speaking State Indicator */}
          <div className="absolute top-4 left-4 z-20 flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/70 border border-slate-800 backdrop-blur-md text-[11px] font-semibold text-slate-300">
            {avatarState === 'speaking' ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-orange-400 animate-bounce" />
                <span className="text-orange-300">Alex Speaking</span>
              </>
            ) : avatarState === 'listening' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                <span className="text-rose-300">Listening to you...</span>
              </>
            ) : avatarState === 'thinking' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <span className="text-amber-300">Alex Thinking...</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Alex Ready</span>
              </>
            )}
          </div>

          {/* 2D Tutor Avatar with canonical alignment */}
          <div className="w-full h-full transform scale-110 sm:scale-125 transition-transform duration-300 flex items-center justify-center">
            <TutorAvatar avatarState={avatarState} />
          </div>

          {/* Real-time speech prompt hint under avatar */}
          {isListening && (
            <div className="absolute bottom-4 inset-x-6 z-20 bg-slate-950/80 backdrop-blur-md border border-slate-800 text-slate-200 text-xs px-3 py-2 rounded-xl text-center truncate shadow-lg">
              {interimTranscript ? (
                <span className="italic text-slate-100 font-mono">"{interimTranscript}"</span>
              ) : (
                <span className="text-slate-400 animate-pulse">Speak your answer now...</span>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Bottom Accessible Microphone Controls */}
      <footer className="w-full max-w-lg mx-auto px-4 pb-8 pt-4 flex flex-col items-center gap-3 relative z-20">
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={isListening ? handleStopRecording : handleStartRecording}
            disabled={isMicDisabled}
            aria-label={isListening ? 'Stop Speaking' : 'Start Speaking'}
            className={`relative w-20 h-20 sm:w-22 sm:h-22 rounded-full flex flex-col items-center justify-center transition-all duration-200 ${
              isListening
                ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-[0_0_30px_rgba(225,29,72,0.6)] animate-pulse scale-105'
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

        <p className="text-[11px] text-slate-400 font-medium text-center">
          {avatarState === 'speaking'
            ? 'Listen carefully to Alex...'
            : isListening
            ? 'Tap the red button when you finish speaking'
            : avatarState === 'thinking'
            ? 'Alex is processing your spoken response...'
            : 'Tap the microphone and speak naturally'}
        </p>
      </footer>
    </div>
  );
};
