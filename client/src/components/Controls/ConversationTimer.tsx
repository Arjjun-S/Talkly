import React from 'react';
import { Clock } from 'lucide-react';

interface ConversationTimerProps {
  durationSeconds: number;
}

export const ConversationTimer: React.FC<ConversationTimerProps> = ({ durationSeconds }) => {
  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100/80 border border-slate-200 text-slate-700 text-xs font-mono font-semibold tracking-wider">
      <Clock className="w-3.5 h-3.5 text-slate-500" />
      <span>{formatTime(durationSeconds)}</span>
    </div>
  );
};
