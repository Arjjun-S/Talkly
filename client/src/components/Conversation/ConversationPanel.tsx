import React, { useState } from 'react';
import { ConversationTurn } from '../../types/conversation';
import { Transcript } from './Transcript';
import { MessageSquareText, ChevronDown, ChevronUp } from 'lucide-react';

interface ConversationPanelProps {
  activePrompt: string;
  conversation: ConversationTurn[];
  interimTranscript?: string;
  isRecording?: boolean;
}

export const ConversationPanel: React.FC<ConversationPanelProps> = ({
  activePrompt,
  conversation,
  interimTranscript,
  isRecording,
}) => {
  const [showFullTranscript, setShowFullTranscript] = useState<boolean>(false);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col gap-3">
      {/* Active Tutor Prompt Speech Card */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm text-center relative overflow-hidden backdrop-blur-sm">
        <div className="text-[11px] font-bold tracking-wider text-indigo-600 uppercase mb-1">
          Tutor says
        </div>
        <p className="text-slate-800 font-medium text-base sm:text-lg leading-relaxed">
          "{activePrompt || 'How are you today?'}"
        </p>
      </div>

      {/* Transcript Drawer Toggle */}
      <div className="bg-white/80 border border-slate-200 rounded-2xl overflow-hidden shadow-sm transition-all duration-300">
        <button
          onClick={() => setShowFullTranscript(!showFullTranscript)}
          className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <MessageSquareText className="w-4 h-4 text-indigo-600" />
            <span>Call Transcript ({conversation.length} turns)</span>
          </div>
          {showFullTranscript ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {showFullTranscript && (
          <div className="h-60 border-t border-slate-100 bg-slate-50/50">
            <Transcript
              conversation={conversation}
              interimTranscript={interimTranscript}
              isRecording={isRecording}
            />
          </div>
        )}
      </div>
    </div>
  );
};
