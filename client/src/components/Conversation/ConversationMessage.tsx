import React from 'react';
import { ConversationTurn } from '../../types/conversation';
import { Bot, User } from 'lucide-react';

interface ConversationMessageProps {
  turn: ConversationTurn;
}

export const ConversationMessage: React.FC<ConversationMessageProps> = ({ turn }) => {
  const isTutor = turn.speaker === 'tutor';

  return (
    <div
      className={`flex items-start gap-2.5 my-2.5 ${
        isTutor ? 'justify-start' : 'justify-end'
      }`}
    >
      {isTutor && (
        <div className="w-7 h-7 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-700 shrink-0 mt-0.5">
          <Bot className="w-4 h-4" />
        </div>
      )}

      <div
        className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
          isTutor
            ? 'bg-white border border-slate-200 text-slate-800 shadow-sm rounded-tl-sm'
            : 'bg-indigo-600 text-white shadow-sm rounded-tr-sm'
        }`}
      >
        <div className="text-[10px] font-semibold tracking-wider uppercase mb-1 opacity-70">
          {isTutor ? 'Tutor' : 'You'}
        </div>
        <div>{turn.text}</div>
      </div>

      {!isTutor && (
        <div className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
          <User className="w-4 h-4" />
        </div>
      )}
    </div>
  );
};
