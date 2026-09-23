import React from 'react';
import { AssessmentMessage, AssessmentClassification } from '../../types/assessment';
import { AnnotatedUserMessage } from './AnnotatedUserMessage';
import { Bot, User, ArrowLeft, Award, Sparkles, MessageSquare } from 'lucide-react';

interface AssessmentReviewProps {
  messages: AssessmentMessage[];
  classification?: AssessmentClassification | null;
  onBackToDashboard: () => void;
  onShowResultCard?: () => void;
}

export const AssessmentReview: React.FC<AssessmentReviewProps> = ({
  messages,
  classification,
  onBackToDashboard,
  onShowResultCard,
}) => {
  // Sort messages by question number and timestamp
  const sortedMessages = [...messages].sort((a, b) => {
    if (a.question_number !== b.question_number) {
      return a.question_number - b.question_number;
    }
    return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
  });

  const totalUserTurns = sortedMessages.filter((m) => m.speaker === 'user').length;
  const totalFeedbackCount = sortedMessages.reduce(
    (acc, m) => acc + (m.feedback ? m.feedback.length : 0),
    0
  );

  return (
    <div className="w-full max-w-3xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      {/* Top Header Card */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToDashboard}
            className="p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
            title="Back to Level Map"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Conversation Review
              </h1>
              {classification?.predicted_cefr && (
                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold">
                  CEFR {classification.predicted_cefr}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Level 1: Find Your Voice · {totalUserTurns} Speaking Turns · Hover over underlined phrases for corrections
            </p>
          </div>
        </div>

        {onShowResultCard && (
          <button
            onClick={onShowResultCard}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors self-end sm:self-auto"
          >
            <Award className="w-4 h-4 text-indigo-600" />
            <span>View CEFR Card</span>
          </button>
        )}
      </div>

      {/* Tip Banner */}
      <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-2.5 shadow-sm">
        <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <span className="font-bold">Interactive Grammar & Expression Feedback:</span>
          <p className="text-amber-800">
            Hover or tap any <span className="underline decoration-amber-500 decoration-wavy underline-offset-4 font-semibold">underlined text</span> below to view the tutor's correction, explanation, and natural alternative. Your original spoken words are preserved verbatim.
          </p>
        </div>
      </div>

      {/* Modern Chat Stream Container */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-4 sm:p-6 shadow-md space-y-4">
        {sortedMessages.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
            No conversation turns found.
          </div>
        ) : (
          sortedMessages.map((msg, index) => {
            const isAi = msg.speaker === 'ai';

            return (
              <div
                key={msg.id || index}
                className={`flex items-start gap-3 my-3 ${isAi ? 'justify-start' : 'justify-end'}`}
              >
                {/* AI Tutor Avatar Icon */}
                {isAi && (
                  <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-md shadow-indigo-200">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                {/* Chat Bubble */}
                <div
                  className={`max-w-[85%] sm:max-w-[75%] px-4 sm:px-5 py-3 rounded-2xl text-sm leading-relaxed ${
                    isAi
                      ? 'bg-slate-50 border border-slate-200/90 text-slate-800 shadow-sm rounded-tl-sm'
                      : 'bg-indigo-600 text-white shadow-sm rounded-tr-sm'
                  }`}
                >
                  {/* Speaker Label & Question indicator */}
                  <div
                    className={`text-[10px] font-bold tracking-wider uppercase mb-1 flex items-center justify-between gap-3 ${
                      isAi ? 'text-slate-400' : 'text-indigo-200'
                    }`}
                  >
                    <span>{isAi ? 'Tutor Alex' : 'You (Spoken)'}</span>
                    <span className="font-mono text-[9px] opacity-80">Q{msg.question_number}</span>
                  </div>

                  {/* Bubble Message Content */}
                  <div className="text-sm">
                    {isAi ? (
                      <span className="text-slate-800 font-normal">{msg.message}</span>
                    ) : (
                      /* User message with inline underlined feedback spans */
                      <div className="text-white font-normal">
                        <AnnotatedUserMessage
                          text={msg.raw_transcript || msg.message}
                          feedback={msg.feedback || []}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* User Avatar Icon */}
                {!isAi && (
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                    <User className="w-4 h-4 text-slate-300" />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Footer Actions */}
      <div className="flex items-center justify-center pt-2">
        <button
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-sm shadow-md transition-all duration-200"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Dashboard Level Map</span>
        </button>
      </div>
    </div>
  );
};
