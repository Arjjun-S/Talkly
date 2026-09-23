import React from 'react';
import { LevelNode } from '../../components/LevelMap/LevelNode';
import { Sparkles, Trophy, Compass, Star, MapPin, Smile } from 'lucide-react';

interface DashboardPageProps {
  onNavigate: (path: string) => void;
}

const LEVEL_DATA = [
  { level: 1, title: 'Find Your Voice', subtitle: '10-Turn Spoken Diagnostic' },
  { level: 2, title: 'Everyday Chit-Chat', subtitle: 'Small talk & greetings' },
  { level: 3, title: 'Cafe & Order', subtitle: 'Ordering food & requests' },
  { level: 4, title: 'Past Adventures', subtitle: 'Storytelling in past tense' },
  { level: 5, title: 'Future Horizons', subtitle: 'Plans & ambitions' },
  { level: 6, title: 'Opinions & Passions', subtitle: 'Expressing likes & dislikes' },
  { level: 7, title: 'Art of Explanation', subtitle: 'Giving clear reasons' },
  { level: 8, title: 'What If Scenarios', subtitle: 'Hypothetical situations' },
  { level: 9, title: 'Debate & Thoughts', subtitle: 'Nuanced perspectives' },
  { level: 10, title: 'Mastery Dialogues', subtitle: 'Fluency & natural flow' },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  // Sinuous horizontal offset percentages for a winding path
  // Values representing percentage offsets from center (-30% to +30%)
  const xOffsets = [0, 24, -20, 22, -24, 18, -22, 20, -18, 0];

  const handleStartLevel1 = () => {
    onNavigate('/dashboard/level/1');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#e0f2fe] via-[#f0fdf4] to-[#fef3c7] text-slate-900 flex flex-col items-center relative overflow-x-hidden selection:bg-orange-200">
      {/* Whimsical 2D Environment Elements (Clouds & Trees) */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {/* Soft background sun glow */}
        <div className="absolute top-12 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-200/40 rounded-full blur-3xl" />

        {/* Floating Illustrated Clouds */}
        <div className="absolute top-20 left-6 sm:left-16 opacity-75 animate-pulse">
          <svg width="120" height="48" viewBox="0 0 120 48" fill="white">
            <path d="M20 36 A16 16 0 0 1 48 24 A22 22 0 0 1 82 20 A18 18 0 0 1 106 36 Z" opacity="0.85" />
          </svg>
        </div>

        <div className="absolute top-44 right-8 sm:right-24 opacity-60">
          <svg width="140" height="54" viewBox="0 0 140 54" fill="white">
            <path d="M25 40 A18 18 0 0 1 58 26 A24 24 0 0 1 96 22 A20 20 0 0 1 125 40 Z" opacity="0.9" />
          </svg>
        </div>

        <div className="absolute top-[680px] left-4 opacity-50">
          <svg width="110" height="42" viewBox="0 0 110 42" fill="white">
            <path d="M18 32 A14 14 0 0 1 44 20 A20 20 0 0 1 76 18 A16 16 0 0 1 98 32 Z" opacity="0.8" />
          </svg>
        </div>

        <div className="absolute top-[1200px] right-6 opacity-60">
          <svg width="130" height="50" viewBox="0 0 130 50" fill="white">
            <path d="M20 36 A16 16 0 0 1 50 24 A22 22 0 0 1 85 20 A18 18 0 0 1 112 36 Z" opacity="0.85" />
          </svg>
        </div>
      </div>

      {/* Sticky Game Header */}
      <header className="w-full max-w-3xl mx-auto px-4 py-3 sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200/80 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-400 text-white flex items-center justify-center shadow-md shadow-orange-200 font-black">
            <Smile className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-extrabold text-slate-900 text-sm sm:text-base leading-tight flex items-center gap-1.5">
              <span>Talkly World</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">English Speaking Adventure</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Stars Pill */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold shadow-xs">
            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
            <span>0 / 30 Stars</span>
          </div>

          {/* Quick Jump to Level 1 */}
          <button
            onClick={handleStartLevel1}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 active:scale-95 text-white text-xs font-bold shadow-md shadow-orange-200 transition-all"
          >
            <span>Play Level 1</span>
          </button>
        </div>
      </header>

      {/* Main Level Map Trail */}
      <main className="relative z-10 w-full max-w-md sm:max-w-lg mx-auto py-10 px-4 flex flex-col items-center">
        {/* Intro Adventure Milestone Header */}
        <div className="mb-10 text-center space-y-2 bg-white/90 backdrop-blur-sm border-2 border-orange-200/80 p-5 rounded-3xl shadow-lg max-w-xs sm:max-w-sm">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-[11px] font-bold">
            <Compass className="w-3.5 h-3.5 text-orange-600" />
            <span>Chapter 1: The Spoken Path</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Start Your Journey
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Click on <strong className="text-orange-600">Level 1</strong> below to begin your diagnostic assessment with Tutor Alex.
          </p>
        </div>

        {/* Vertical Winding Path Container */}
        <div className="relative w-full py-6 flex flex-col items-center">
          {/* Continuous SVG Winding Track Line */}
          <svg
            className="absolute top-0 left-1/2 -translate-x-1/2 w-72 sm:w-96 h-full pointer-events-none z-0"
            viewBox="0 0 300 1800"
            fill="none"
            preserveAspectRatio="none"
          >
            {/* Soft Shadow Path */}
            <path
              d="M 150 40 
                 C 230 110, 230 170, 150 240
                 C 70 310, 70 370, 150 440
                 C 230 510, 230 570, 150 640
                 C 70 710, 70 770, 150 840
                 C 230 910, 230 970, 150 1040
                 C 70 1110, 70 1170, 150 1240
                 C 230 1310, 230 1370, 150 1440
                 C 70 1510, 70 1570, 150 1640
                 C 210 1700, 180 1740, 150 1780"
              stroke="#cbd5e1"
              strokeWidth="24"
              strokeLinecap="round"
            />
            {/* Stepping Track Dashed Line */}
            <path
              d="M 150 40 
                 C 230 110, 230 170, 150 240
                 C 70 310, 70 370, 150 440
                 C 230 510, 230 570, 150 640
                 C 70 710, 70 770, 150 840
                 C 230 910, 230 970, 150 1040
                 C 70 1110, 70 1170, 150 1240
                 C 230 1310, 230 1370, 150 1440
                 C 70 1510, 70 1570, 150 1640
                 C 210 1700, 180 1740, 150 1780"
              stroke="#f8fafc"
              strokeWidth="10"
              strokeDasharray="14 14"
              strokeLinecap="round"
            />
          </svg>

          {/* 10 Level Nodes distributed along the vertical trail */}
          <div className="relative z-10 w-full flex flex-col space-y-16 sm:space-y-20">
            {LEVEL_DATA.map((lvl, index) => {
              const isActive = lvl.level === 1;
              const xOffset = xOffsets[index];

              return (
                <div
                  key={lvl.level}
                  className="w-full flex justify-center transition-transform"
                  style={{
                    transform: `translateX(${xOffset}%)`,
                  }}
                >
                  <LevelNode
                    levelNumber={lvl.level}
                    title={lvl.title}
                    subtitle={lvl.subtitle}
                    isActive={isActive}
                    onClick={handleStartLevel1}
                  />
                </div>
              );
            })}
          </div>

          {/* Castle / Final Milestone Badge at the bottom of the map */}
          <div className="mt-20 flex flex-col items-center text-center space-y-2 relative z-10">
            <div className="w-16 h-16 rounded-3xl bg-slate-900 text-amber-400 flex items-center justify-center shadow-xl border-4 border-amber-300">
              <Trophy className="w-8 h-8 fill-amber-400 text-amber-400" />
            </div>
            <span className="text-xs font-black uppercase tracking-wider text-slate-700">
              Fluency Kingdom
            </span>
            <p className="text-[11px] text-slate-500 max-w-[200px]">
              Complete all levels to master English conversation.
            </p>
          </div>
        </div>
      </main>

      {/* Floating Action / Guidance Bar at Bottom */}
      <div className="sticky bottom-4 z-40 w-full max-w-sm px-4 pointer-events-none">
        <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md text-white rounded-2xl p-3 shadow-2xl flex items-center justify-between border border-slate-700/60">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <div className="text-left">
              <p className="text-xs font-bold leading-tight">Level 1 Ready</p>
              <p className="text-[10px] text-slate-400">Tutor Alex is waiting for you</p>
            </div>
          </div>

          <button
            onClick={handleStartLevel1}
            className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 active:scale-95 text-white text-xs font-black shadow-md transition-all"
          >
            Start
          </button>
        </div>
      </div>
    </div>
  );
};
