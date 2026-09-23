import React from 'react';
import { Star, Lock, Sparkles, Play } from 'lucide-react';

interface LevelNodeProps {
  levelNumber: number;
  title: string;
  subtitle?: string;
  isActive: boolean;
  isCompleted?: boolean;
  onClick: () => void;
}

export const LevelNode: React.FC<LevelNodeProps> = ({
  levelNumber,
  title,
  subtitle,
  isActive,
  isCompleted = false,
  onClick,
}) => {
  return (
    <div className="relative flex flex-col items-center group select-none">
      {/* Three Small Stars Arc Above Node */}
      <div className="flex items-center justify-center gap-1.5 mb-2">
        <Star
          className={`w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-110 -rotate-12 ${
            isActive || isCompleted
              ? 'fill-amber-400 text-amber-500 filter drop-shadow'
              : 'fill-slate-300 text-slate-400 opacity-60'
          }`}
        />
        <Star
          className={`w-4.5 h-4.5 -translate-y-1 transition-transform duration-200 group-hover:scale-125 ${
            isActive || isCompleted
              ? 'fill-amber-300 text-amber-400 filter drop-shadow-md animate-pulse'
              : 'fill-slate-300 text-slate-400 opacity-60'
          }`}
        />
        <Star
          className={`w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-110 rotate-12 ${
            isActive || isCompleted
              ? 'fill-amber-400 text-amber-500 filter drop-shadow'
              : 'fill-slate-300 text-slate-400 opacity-60'
          }`}
        />
      </div>

      {/* Main 3D Rounded Level Button */}
      <button
        onClick={isActive ? onClick : undefined}
        disabled={!isActive}
        aria-label={`Level ${levelNumber}: ${title}`}
        className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-full flex flex-col items-center justify-center transition-all duration-300 ${
          isActive
            ? 'cursor-pointer active:translate-y-1 active:shadow-md hover:scale-105 shadow-[0_10px_0_0_#c2410c,0_15px_25px_rgba(234,88,12,0.4)] bg-gradient-to-b from-amber-400 via-orange-500 to-rose-500 border-4 border-amber-200'
            : 'cursor-not-allowed opacity-80 shadow-[0_8px_0_0_#94a3b8] bg-gradient-to-b from-slate-200 to-slate-300 border-4 border-slate-100 text-slate-400'
        }`}
      >
        {/* Glow halo for active level */}
        {isActive && (
          <span className="absolute -inset-2 rounded-full bg-orange-400/30 blur-md animate-pulse pointer-events-none" />
        )}

        {/* Center Star or Lock */}
        {isActive ? (
          <div className="relative z-10 flex flex-col items-center justify-center">
            <Star className="w-9 h-9 sm:w-11 sm:h-11 fill-amber-100 text-white drop-shadow-md" />
            <span className="text-[11px] font-black text-white uppercase tracking-wider drop-shadow-sm mt-0.5">
              Start
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center">
            <Lock className="w-7 h-7 sm:w-8 sm:h-8 text-slate-400 drop-shadow-sm" />
            <span className="text-[10px] font-bold text-slate-500 mt-1">Lvl {levelNumber}</span>
          </div>
        )}
      </button>

      {/* Level Title Banner / Tooltip Tag */}
      <div className="mt-3 text-center">
        {isActive ? (
          <div
            onClick={onClick}
            className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border-2 border-orange-400 shadow-md hover:bg-orange-50 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
            <div className="text-left">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-orange-600">
                Level 1 Assessment
              </span>
              <span className="block text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                {title}
              </span>
            </div>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/70 border border-slate-200 text-slate-500 shadow-sm backdrop-blur-xs">
            <span className="text-[11px] font-semibold">
              Level {levelNumber}: {title}
            </span>
          </div>
        )}

        {subtitle && (
          <p className="text-[10px] text-slate-500 max-w-[140px] truncate mt-0.5">{subtitle}</p>
        )}
      </div>
    </div>
  );
};
