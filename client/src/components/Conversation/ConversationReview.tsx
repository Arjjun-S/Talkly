import React from 'react';
import { ConversationTurn } from '../../types/conversation';
import { Trophy, Clock, MessageSquare, RotateCcw } from 'lucide-react';
import { ConversationMessage } from './ConversationMessage';

interface ConversationReviewProps {
  conversation: ConversationTurn[];
  durationSeconds: number;
  onPracticeAgain: () => void;
}

export const ConversationReview: React.FC<ConversationReviewProps> = ({
  conversation,
  durationSeconds,
  onPracticeAgain,
}) => {
  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const userTurnCount = conversation.filter((t) => t.speaker === 'user').length;

  return (
    <div className="w-full max-w-2xl mx-auto py-8 px-4 sm:px-6">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl text-center space-y-6">
        {/* Celebration Header */}
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-100 text-indigo-600 mb-2">
          <Trophy className="w-8 h-8" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Conversation Complete 🎉
        </h1>
        <p className="text-slate-600 text-sm max-w-md mx-auto">
          Great job practicing your spoken English today! Here is a review of your call session.
        </p>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 max-w-md mx-auto py-2">
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex flex-col items-center justify-center">
            <Clock className="w-5 h-5 text-indigo-600 mb-1" />
            <span className="text-2xl font-bold text-slate-900 font-mono">
              {formatTime(durationSeconds)}
            </span>
            <span className="text-xs text-slate-500 font-medium">Practice Time</span>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex flex-col items-center justify-center">
            <MessageSquare className="w-5 h-5 text-indigo-600 mb-1" />
            <span className="text-2xl font-bold text-slate-900 font-mono">
              {userTurnCount}
            </span>
            <span className="text-xs text-slate-500 font-medium font-sans">Speaking Turns</span>
          </div>
        </div>

        {/* Full Conversation History Log */}
        <div className="text-left pt-4">
          <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-3">
            Full Transcript
          </h2>
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 max-h-80 overflow-y-auto space-y-2">
            {conversation.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-4">No conversation turns recorded.</p>
            ) : (
              conversation.map((turn) => (
                <ConversationMessage key={turn.id} turn={turn} />
              ))
            )}
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-4 flex items-center justify-center gap-4">
          <button
            onClick={onPracticeAgain}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-lg shadow-indigo-200 transition-all duration-200 active:scale-95"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Practice Again</span>
          </button>
        </div>
      </div>
    </div>
  );
};
