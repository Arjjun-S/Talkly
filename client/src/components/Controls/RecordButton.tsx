import React from 'react';
import { Mic, MicOff, Loader2 } from 'lucide-react';
import { ConversationState } from '../../types/conversation';

interface RecordButtonProps {
  state: ConversationState;
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  disabled?: boolean;
}

export const RecordButton: React.FC<RecordButtonProps> = ({
  state,
  isRecording,
  onStartRecording,
  onStopRecording,
  disabled = false,
}) => {
  const isThinking = state === 'thinking';
  const isSpeaking = state === 'speaking';
  const isDisabled = disabled || isThinking || isSpeaking;

  const handleClick = () => {
    if (isDisabled) return;
    if (isRecording) {
      onStopRecording();
    } else {
      onStartRecording();
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        onClick={handleClick}
        disabled={isDisabled}
        aria-label={
          isRecording
            ? 'Stop recording speech'
            : isThinking
            ? 'Thinking'
            : 'Start speaking to tutor'
        }
        className={`relative group p-5 rounded-full shadow-lg transition-all duration-300 transform active:scale-95 focus:outline-none focus:ring-4 focus:ring-indigo-300 ${
          isRecording
            ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse ring-4 ring-rose-200'
            : isThinking
            ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
            : isDisabled
            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
            : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200 hover:shadow-indigo-300'
        }`}
      >
        {isThinking ? (
          <Loader2 className="w-8 h-8 animate-spin" />
        ) : isRecording ? (
          <MicOff className="w-8 h-8" />
        ) : (
          <Mic className="w-8 h-8" />
        )}
      </button>

      <span className="text-xs font-semibold text-slate-600 tracking-wide">
        {isRecording
          ? 'Tap to send speech'
          : isThinking
          ? 'Processing...'
          : isSpeaking
          ? 'Listening to tutor'
          : 'Tap to speak'}
      </span>
    </div>
  );
};
