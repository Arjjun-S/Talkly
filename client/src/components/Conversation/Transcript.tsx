import React, { useRef, useEffect } from 'react';
import { ConversationTurn } from '../../types/conversation';
import { ConversationMessage } from './ConversationMessage';

interface TranscriptProps {
  conversation: ConversationTurn[];
  interimTranscript?: string;
  isRecording?: boolean;
}

export const Transcript: React.FC<TranscriptProps> = ({
  conversation,
  interimTranscript,
  isRecording,
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation, interimTranscript]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        {conversation.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-xs font-medium italic">
            Conversation will appear here...
          </div>
        ) : (
          conversation.map((turn) => (
            <ConversationMessage key={turn.id} turn={turn} />
          ))
        )}

        {/* Live Interim Transcript Bubble */}
        {isRecording && (
          <div className="flex justify-end my-2">
            <div className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-tr-sm bg-indigo-50 border border-indigo-200 text-indigo-900 text-sm italic animate-pulse">
              <div className="text-[10px] font-semibold tracking-wider uppercase mb-1 text-indigo-600">
                Listening...
              </div>
              <div>{interimTranscript || 'Speak now...'}</div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
};
