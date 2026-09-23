import React, { useState } from 'react';
import { CorrectionFeedback } from '../../types/assessment';
import { Sparkles, Info } from 'lucide-react';

interface FeedbackTooltipProps {
  text: string;
  feedback: CorrectionFeedback;
}

export const FeedbackTooltip: React.FC<FeedbackTooltipProps> = ({ text, feedback }) => {
  const [isOpen, setIsOpen] = useState(false);

  const formatFeedbackType = (type: string) => {
    return type
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  const getBadgeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'tense':
      case 'grammar':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'word_choice':
      case 'vocabulary':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'natural_expression':
      case 'fluency':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      default:
        return 'bg-rose-100 text-rose-800 border-rose-200';
    }
  };

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
      onClick={() => setIsOpen((prev) => !prev)}
    >
      {/* Interactive Underlined Text */}
      <span className="underline decoration-amber-500 decoration-wavy decoration-2 underline-offset-4 bg-amber-500/15 hover:bg-amber-500/25 px-1 py-0.5 rounded cursor-pointer transition-colors font-medium text-slate-900">
        {text}
      </span>

      {/* Popover Tooltip Card */}
      {isOpen && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 sm:w-80 bg-slate-900 text-white rounded-2xl p-4 shadow-2xl z-50 pointer-events-auto border border-slate-700/80 text-left animate-in fade-in zoom-in-95 duration-150 block"
        >
          {/* Header with Type Pill */}
          <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-800">
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getBadgeColor(
                feedback.feedback_type
              )}`}
            >
              {formatFeedbackType(feedback.feedback_type)}
            </span>
            <span className="flex items-center gap-1 text-[11px] text-amber-400 font-semibold">
              <Sparkles className="w-3 h-3" />
              <span>Suggested Correction</span>
            </span>
          </div>

          {/* Original vs Corrected comparison */}
          <div className="space-y-1.5 text-xs">
            <div className="flex items-baseline gap-2">
              <span className="text-slate-400 text-[11px] w-14 shrink-0 font-medium">Spoken:</span>
              <span className="text-rose-300 line-through font-mono font-medium">
                "{feedback.original_text}"
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-emerald-400 text-[11px] w-14 shrink-0 font-medium">Natural:</span>
              <span className="text-emerald-300 font-mono font-semibold">
                "{feedback.corrected_text}"
              </span>
            </div>
          </div>

          {/* Explanation */}
          <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-start gap-1.5 text-[11px] text-slate-300 leading-relaxed">
            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <span>{feedback.explanation}</span>
          </div>

          {/* Arrow */}
          <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900 block w-0 h-0" />
        </span>
      )}
    </span>
  );
};
