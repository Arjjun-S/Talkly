import React from 'react';
import { ConversationState } from '../../types/conversation';

interface StatusIndicatorProps {
  state: ConversationState;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ state }) => {
  const getBadgeStyle = () => {
    switch (state) {
      case 'listening':
        return {
          bg: 'bg-rose-50 border-rose-200 text-rose-700',
          dot: 'bg-rose-500 animate-ping',
          text: 'Listening...',
        };
      case 'thinking':
        return {
          bg: 'bg-amber-50 border-amber-200 text-amber-700',
          dot: 'bg-amber-500 animate-pulse',
          text: 'Thinking · · ·',
        };
      case 'speaking':
        return {
          bg: 'bg-indigo-50 border-indigo-200 text-indigo-700',
          dot: 'bg-indigo-600 animate-bounce',
          text: 'Tutor Speaking',
        };
      case 'review':
        return {
          bg: 'bg-slate-50 border-slate-200 text-slate-700',
          dot: 'bg-slate-400',
          text: 'Call Ended',
        };
      case 'idle':
      default:
        return {
          bg: 'bg-emerald-50 border-emerald-200 text-emerald-700',
          dot: 'bg-emerald-500',
          text: 'Your turn',
        };
    }
  };

  const style = getBadgeStyle();

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold tracking-wide transition-all duration-300 ${style.bg}`}>
      <span className="relative flex h-2 w-2">
        <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${style.dot}`} />
        <span className={`relative inline-flex rounded-full h-2 w-2 ${style.dot.split(' ')[0]}`} />
      </span>
      <span>{style.text}</span>
    </div>
  );
};
