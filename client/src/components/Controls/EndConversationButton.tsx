import React from 'react';
import { PhoneOff } from 'lucide-react';

interface EndConversationButtonProps {
  onEnd: () => void;
}

export const EndConversationButton: React.FC<EndConversationButtonProps> = ({ onEnd }) => {
  return (
    <button
      onClick={onEnd}
      aria-label="End conversation call"
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-semibold text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-rose-400 active:scale-95"
    >
      <PhoneOff className="w-4 h-4" />
      <span>End Call</span>
    </button>
  );
};
