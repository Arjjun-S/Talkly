import React from 'react';
import { Sparkles, ArrowRight, Award, CheckCircle2, RotateCcw } from 'lucide-react';
import { AssessmentClassification } from '../../types/assessment';

interface ClassificationResultProps {
  classification: AssessmentClassification;
  onViewReview: () => void;
  onBackToDashboard: () => void;
}

const CEFR_DESCRIPTIONS: Record<string, { title: string; subtitle: string; color: string; badgeBg: string }> = {
  A1: {
    title: 'Beginner',
    subtitle: 'Can understand and use familiar everyday expressions and very basic phrases.',
    color: 'text-amber-600',
    badgeBg: 'bg-amber-500',
  },
  A2: {
    title: 'Elementary',
    subtitle: 'Can communicate in simple, routine tasks requiring a direct exchange of information.',
    color: 'text-emerald-600',
    badgeBg: 'bg-emerald-500',
  },
  B1: {
    title: 'Intermediate',
    subtitle: 'Can handle most daily conversational situations, describe experiences, events, and opinions clearly.',
    color: 'text-blue-600',
    badgeBg: 'bg-blue-600',
  },
  B2: {
    title: 'Upper Intermediate',
    subtitle: 'Can interact with fluency and spontaneity that makes regular interaction quite comfortable.',
    color: 'text-indigo-600',
    badgeBg: 'bg-indigo-600',
  },
  C1: {
    title: 'Advanced',
    subtitle: 'Can express ideas fluently and spontaneously without much obvious searching for expressions.',
    color: 'text-purple-600',
    badgeBg: 'bg-purple-600',
  },
  C2: {
    title: 'Mastery',
    subtitle: 'Can express themselves spontaneously, very fluently, and precisely, differentiating finer shades of meaning.',
    color: 'text-rose-600',
    badgeBg: 'bg-rose-600',
  },
};

export const ClassificationResult: React.FC<ClassificationResultProps> = ({
  classification,
  onViewReview,
  onBackToDashboard,
}) => {
  const levelKey = (classification.predicted_cefr || 'B1').toUpperCase();
  const info = CEFR_DESCRIPTIONS[levelKey] || CEFR_DESCRIPTIONS['B1'];

  return (
    <div className="w-full max-w-xl mx-auto py-8 px-4 animate-in fade-in zoom-in-95 duration-300">
      <div className="bg-white border border-slate-200/90 rounded-3xl p-8 sm:p-10 shadow-2xl text-center space-y-7 relative overflow-hidden">
        {/* Subtle decorative background gradient */}
        <div className="absolute -top-24 -right-24 w-52 h-52 bg-indigo-100 rounded-full blur-3xl pointer-events-none opacity-60" />
        <div className="absolute -bottom-24 -left-24 w-52 h-52 bg-amber-100 rounded-full blur-3xl pointer-events-none opacity-60" />

        {/* Top Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Level 1 Assessment Completed</span>
        </div>

        {/* Header */}
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-widest font-bold text-slate-400">
            Official Spoken Assessment Result
          </p>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Your English Level
          </h1>
        </div>

        {/* Big CEFR Level Card */}
        <div className="relative inline-flex flex-col items-center justify-center p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-slate-50 to-slate-100/90 border border-slate-200 shadow-inner w-full max-w-sm mx-auto">
          <div className="flex items-center justify-center gap-2 text-amber-500 mb-2">
            <Sparkles className="w-5 h-5 fill-amber-400 text-amber-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">CEFR Standard</span>
            <Sparkles className="w-5 h-5 fill-amber-400 text-amber-400" />
          </div>

          <div
            className={`w-28 h-28 rounded-3xl ${info.badgeBg} text-white flex items-center justify-center text-5xl font-black shadow-xl shadow-slate-300 transform transition-transform hover:scale-105`}
          >
            {levelKey}
          </div>

          <div className="mt-4">
            <h2 className="text-2xl font-bold text-slate-900">{info.title}</h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-xs leading-relaxed">
              {info.subtitle}
            </p>
          </div>
        </div>

        {/* Feedback note */}
        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
          You completed your first 10-turn English conversation! Your speech transcript and AI tutor corrections are ready for review.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={onViewReview}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-sm shadow-lg shadow-indigo-200 transition-all duration-200"
          >
            <span>Review Full Conversation</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={onBackToDashboard}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-semibold text-sm transition-all duration-200"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Back to Level Map</span>
          </button>
        </div>
      </div>
    </div>
  );
};
