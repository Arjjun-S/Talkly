import React, { useEffect } from 'react';
import { useTutorConversation } from './hooks/useTutorConversation';
import { TutorAvatar } from './components/Avatar/TutorAvatar';
import { ConversationPanel } from './components/Conversation/ConversationPanel';
import { ConversationReview } from './components/Conversation/ConversationReview';
import { RecordButton } from './components/Controls/RecordButton';
import { EndConversationButton } from './components/Controls/EndConversationButton';
import { ConversationTimer } from './components/Controls/ConversationTimer';
import { StatusIndicator } from './components/UI/StatusIndicator';
import { LoadingState } from './components/UI/LoadingState';
import { Video, AlertCircle, Sparkles } from 'lucide-react';

export const App: React.FC = () => {
  const {
    conversation,
    currentState,
    appPhase,
    avatarState,
    activePrompt,
    sessionDuration,
    hasStarted,
    isRecording,
    interimTranscript,
    micError,
    sttError,
    apiError,
    startConversation,
    startRecording,
    stopRecording,
    endConversation,
    resetConversation,
  } = useTutorConversation();

  // Auto-start initial call greeting when app mounts
  useEffect(() => {
    if (!hasStarted) {
      startConversation();
    }
  }, [hasStarted, startConversation]);

  if (appPhase === 'review') {
    return (
      <div className="min-h-screen bg-[#f8f9fc] flex items-center justify-center p-4">
        <ConversationReview
          conversation={conversation}
          durationSeconds={sessionDuration}
          onPracticeAgain={resetConversation}
        />
      </div>
    );
  }

  const activeError = micError || sttError || apiError;

  return (
    <div className="min-h-screen bg-[#f8f9fc] text-slate-900 flex flex-col justify-between selection:bg-indigo-100">
      {/* Video Call Navigation Header */}
      <header className="w-full max-w-5xl mx-auto px-4 py-4 flex items-center justify-between border-b border-slate-200/60 bg-white/60 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-200">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 text-base leading-tight flex items-center gap-1.5">
              <span>AI English Tutor</span>
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">1-on-1 Spoken English Practice</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <ConversationTimer durationSeconds={sessionDuration} />
          <StatusIndicator state={currentState} />
        </div>
      </header>

      {/* Main Video Call Screen Body */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 flex flex-col justify-center items-center gap-6">
        {/* Error Alert Box */}
        {activeError && (
          <div className="w-full max-w-md bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-2xl flex items-center gap-3 text-xs sm:text-sm shadow-sm animate-fade-in">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <div className="flex-1">{activeError}</div>
          </div>
        )}

        {/* Video Call Frame with 2D Avatar */}
        <div className="relative w-full max-w-md bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col items-center justify-center overflow-hidden">
          {/* Top Video Tag */}
          <div className="absolute top-4 left-4 z-20 flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/75 backdrop-blur-sm text-white text-[11px] font-medium tracking-wide">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Tutor Alex</span>
          </div>

          {/* Avatar Canvas */}
          <TutorAvatar avatarState={avatarState} />

          {/* Thinking overlay if processing */}
          {currentState === 'thinking' && (
            <div className="mt-2">
              <LoadingState message="Thinking · · ·" />
            </div>
          )}
        </div>

        {/* Active Conversation Prompt & Drawer */}
        <div className="w-full">
          <ConversationPanel
            activePrompt={activePrompt}
            conversation={conversation}
            interimTranscript={interimTranscript}
            isRecording={isRecording}
          />
        </div>
      </main>

      {/* Bottom Floating Control Bar */}
      <footer className="w-full bg-white/80 border-t border-slate-200/80 backdrop-blur-lg py-4 px-6 sticky bottom-0 z-30">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div className="w-24">
            {/* Left side empty or call meta */}
          </div>

          {/* Center Record Button */}
          <RecordButton
            state={currentState}
            isRecording={isRecording}
            onStartRecording={startRecording}
            onStopRecording={stopRecording}
          />

          {/* Right End Call Button */}
          <div className="w-24 flex justify-end">
            <EndConversationButton onEnd={endConversation} />
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
