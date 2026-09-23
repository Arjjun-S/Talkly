import React, { useState, useEffect, useRef } from 'react';
import { useTutorConversation } from './hooks/useTutorConversation';
import { TutorAvatar } from './components/Avatar/TutorAvatar';
import { Character, CharacterRef, ExpressionState } from './components/Character';
import { AlignPage } from './components/Align/AlignPage';
import { ConversationPanel } from './components/Conversation/ConversationPanel';
import { ConversationReview } from './components/Conversation/ConversationReview';
import { RecordButton } from './components/Controls/RecordButton';
import { EndConversationButton } from './components/Controls/EndConversationButton';
import { ConversationTimer } from './components/Controls/ConversationTimer';
import { StatusIndicator } from './components/UI/StatusIndicator';
import { LoadingState } from './components/UI/LoadingState';
import { Video, AlertCircle, Sparkles, Smile, Sliders } from 'lucide-react';

import { DashboardPage } from './pages/Dashboard/DashboardPage';
import { LevelAssessmentPage } from './pages/Level/LevelAssessmentPage';

export const App: React.FC = () => {
  const [currentPath, setCurrentPath] = useState<string>(
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [activeTab, setActiveTab] = useState<'character-demo' | 'tutor-call'>('character-demo');

  // GSAP Character Ref & State
  const characterRef = useRef<CharacterRef>(null);
  const [expression, setExpression] = useState<ExpressionState>('idle');
  const [isTalking, setIsTalking] = useState<boolean>(false);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  };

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
    sttError,
    apiError,
    startConversation,
    startRecording,
    stopRecording,
    endConversation,
    resetConversation,
  } = useTutorConversation();

  // Listen to browser back/forward history for routing
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Route check for Level 1 Assessment Screen
  if (currentPath.startsWith('/dashboard/level/1')) {
    return <LevelAssessmentPage onNavigate={navigate} />;
  }

  // Route check for Dashboard Level Map (/dashboard and root /)
  if (currentPath === '/dashboard' || currentPath === '/') {
    return <DashboardPage onNavigate={navigate} />;
  }

  // Route check for /align
  if (currentPath === '/align') {
    return <AlignPage />;
  }

  const handleExpressionClick = (expr: ExpressionState) => {
    if (expr === 'talk') {
      if (isTalking) {
        setIsTalking(false);
        setExpression('idle');
        characterRef.current?.stopTalking();
      } else {
        setIsTalking(true);
        setExpression('talk');
        characterRef.current?.startTalking();
      }
    } else {
      setIsTalking(false);
      setExpression(expr);
      characterRef.current?.setExpression(expr);
    }
  };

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

  const activeError = sttError || apiError;

  return (
    <div className="min-h-screen bg-[#f8f9fc] text-slate-900 flex flex-col justify-between selection:bg-indigo-100">
      {/* App Header with Tab Switcher & Alignment Studio Link */}
      <header className="w-full max-w-5xl mx-auto px-4 py-4 flex items-center justify-between border-b border-slate-200/60 bg-white/60 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-200">
            <Smile className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 text-base leading-tight flex items-center gap-1.5">
              <span>Refined 2D Character</span>
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">Single Source of Truth Alignment System</p>
          </div>
        </div>

        {/* View Mode Selector Tabs & Alignment Link */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setActiveTab('character-demo')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'character-demo'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              GSAP Character System
            </button>
            <button
              onClick={() => setActiveTab('tutor-call')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'tutor-call'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              AI Tutor Video Call
            </button>
          </div>

          <button
            onClick={() => {
              window.history.pushState({}, '', '/align');
              setCurrentPath('/align');
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-sm"
          >
            <Sliders className="w-3.5 h-3.5 text-indigo-400" />
            <span>Alignment Studio (/align)</span>
          </button>
        </div>
      </header>

      {/* Main Tab Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex flex-col justify-center items-center gap-6">
        {activeTab === 'character-demo' ? (
          /* Character Animation System Demo View */
          <div className="w-full flex flex-col items-center gap-8">
            <div className="text-center space-y-2 max-w-md">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                Refined 2D Character System
              </h2>
              <p className="text-slate-600 text-xs sm:text-sm">
                Proportionally balanced eyes and natural talking mouth loaded from saved alignment configuration.
              </p>
            </div>

            {/* Character Stage Card */}
            <div className="relative w-full max-w-sm bg-white border border-slate-200/80 rounded-3xl p-8 shadow-xl flex flex-col items-center justify-center overflow-hidden">
              <div className="absolute top-4 left-4 z-20 flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold">
                <span>State: {isTalking ? 'TALK (looping)' : expression.toUpperCase()}</span>
              </div>

              <Character
                ref={characterRef}
                expression={expression}
                isTalking={isTalking}
                onExpressionComplete={() => {
                  if (expression !== 'idle' && !isTalking) {
                    setExpression('idle');
                  }
                }}
              />
            </div>

            {/* Animation Testing Control Buttons */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm w-full max-w-md space-y-3">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider text-center">
                Animation Control Panel
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                <button
                  onClick={() => handleExpressionClick('idle')}
                  className={`px-3 py-2 rounded-xl font-semibold text-xs transition-all duration-200 active:scale-95 border ${
                    expression === 'idle' && !isTalking
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  Idle
                </button>

                <button
                  onClick={() => handleExpressionClick('blink')}
                  className="px-3 py-2 rounded-xl font-semibold text-xs bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-all duration-200 active:scale-95"
                >
                  Blink
                </button>

                <button
                  onClick={() => handleExpressionClick('talk')}
                  className={`px-3 py-2 rounded-xl font-semibold text-xs transition-all duration-200 active:scale-95 border ${
                    isTalking
                      ? 'bg-rose-600 text-white border-rose-600 shadow-md animate-pulse'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {isTalking ? 'Stop Talk' : 'Talk'}
                </button>

                <button
                  onClick={() => handleExpressionClick('laugh')}
                  className={`px-3 py-2 rounded-xl font-semibold text-xs transition-all duration-200 active:scale-95 border ${
                    expression === 'laugh' && !isTalking
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  Laugh
                </button>

                <button
                  onClick={() => handleExpressionClick('surprise')}
                  className={`px-3 py-2 rounded-xl font-semibold text-xs transition-all duration-200 active:scale-95 border col-span-3 sm:col-span-1 ${
                    expression === 'surprise' && !isTalking
                      ? 'bg-amber-500 text-white border-amber-500 shadow-md'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  Surprise
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Original Video Call Mode View */
          <div className="w-full flex flex-col items-center gap-6">
            {activeError && (
              <div className="w-full max-w-md bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-2xl flex items-center gap-3 text-xs sm:text-sm shadow-sm">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <div className="flex-1">{activeError}</div>
              </div>
            )}

            <div className="relative w-full max-w-md bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col items-center justify-center overflow-hidden">
              <div className="absolute top-4 left-4 z-20 flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/75 backdrop-blur-sm text-white text-[11px] font-medium tracking-wide">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Tutor Alex</span>
              </div>

              <TutorAvatar avatarState={avatarState} />

              {currentState === 'thinking' && (
                <div className="mt-2">
                  <LoadingState message="Thinking · · ·" />
                </div>
              )}
            </div>

            <div className="w-full">
              <ConversationPanel
                activePrompt={activePrompt}
                conversation={conversation}
                interimTranscript={interimTranscript}
                isRecording={isRecording}
              />
            </div>
          </div>
        )}
      </main>

      {/* Footer Controls */}
      {activeTab === 'tutor-call' && (
        <footer className="w-full bg-white/80 border-t border-slate-200/80 backdrop-blur-lg py-4 px-6 sticky bottom-0 z-30">
          <div className="max-w-xl mx-auto flex items-center justify-between">
            <div className="w-24">
              <ConversationTimer durationSeconds={sessionDuration} />
            </div>

            <RecordButton
              state={currentState}
              isRecording={isRecording}
              onStartRecording={startRecording}
              onStopRecording={stopRecording}
            />

            <div className="w-24 flex justify-end">
              <EndConversationButton onEnd={endConversation} />
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};

export default App;
