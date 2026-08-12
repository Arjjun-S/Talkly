import React from 'react';
import { motion } from 'framer-motion';
import { AvatarState } from '../../types/avatar';
import { useAvatarAnimation } from '../../hooks/useAvatarAnimation';
import { AvatarEyes } from './AvatarEyes';
import { AvatarMouth } from './AvatarMouth';
import { AvatarEyebrows } from './AvatarEyebrows';
import './avatar.css';

interface TutorAvatarProps {
  avatarState: AvatarState;
}

export const TutorAvatar: React.FC<TutorAvatarProps> = ({ avatarState }) => {
  const { mouthState, eyeState, eyebrowState } = useAvatarAnimation(avatarState);

  // Dynamic animation class for head movement
  const headAnimClass =
    avatarState === 'speaking'
      ? 'avatar-head-speaking'
      : avatarState === 'thinking'
      ? 'avatar-head-thinking'
      : avatarState === 'listening'
      ? 'avatar-head-listening'
      : 'avatar-head-idle';

  return (
    <div className="relative w-full max-w-[340px] aspect-square flex items-center justify-center mx-auto">
      {/* Background Soft Glow Aura */}
      <motion.div
        animate={{
          scale: avatarState === 'speaking' ? [1, 1.05, 1] : 1,
          opacity: avatarState === 'speaking' ? 0.35 : 0.2,
        }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-4 rounded-full bg-gradient-to-tr from-indigo-300 via-sky-200 to-purple-300 blur-2xl pointer-events-none"
      />

      <svg
        viewBox="0 0 400 400"
        className="w-full h-full drop-shadow-xl relative z-10 select-none overflow-visible"
        aria-label="AI English Tutor Avatar"
      >
        {/* Layer 1: Body & Clothing */}
        <g id="avatar-body">
          {/* Shoulders / Sweater */}
          <path
            d="M 80 380 Q 200 310 320 380 L 340 400 L 60 400 Z"
            fill="#4f46e5"
          />
          {/* Collar Details */}
          <path
            d="M 160 325 L 200 355 L 240 325 Z"
            fill="#ffffff"
          />
          {/* Inner Shirt Collar */}
          <path
            d="M 175 320 L 200 342 L 225 320 Z"
            fill="#e0e7ff"
          />
        </g>

        {/* Animated Head Group */}
        <g className={headAnimClass} style={{ transformOrigin: '200px 240px' }}>
          {/* Layer 2: Neck */}
          <g id="avatar-neck">
            <rect x="175" y="270" width="50" height="60" rx="10" fill="#f8fafc" stroke="#e2e8f0" />
            <path d="M 175 270 Q 200 285 225 270" fill="#e2e8f0" opacity="0.4" />
          </g>

          {/* Layer 3: Left & Right Ears */}
          <g id="avatar-ears">
            {/* Left Ear */}
            <ellipse cx="98" cy="165" rx="14" ry="22" fill="#ffedd5" stroke="#fdba74" strokeWidth="1.5" />
            <ellipse cx="98" cy="165" rx="7" ry="11" fill="#fed7aa" opacity="0.6" />

            {/* Right Ear */}
            <ellipse cx="302" cy="165" rx="14" ry="22" fill="#ffedd5" stroke="#fdba74" strokeWidth="1.5" />
            <ellipse cx="302" cy="165" rx="7" ry="11" fill="#fed7aa" opacity="0.6" />
          </g>

          {/* Layer 4: Head Shape / Skin */}
          <g id="avatar-head-skin">
            <rect
              x="105"
              y="70"
              width="190"
              height="215"
              rx="95"
              fill="#ffedd5"
              stroke="#fdba74"
              strokeWidth="2"
            />
            {/* Soft Cheek Blush */}
            <ellipse cx="130" cy="180" rx="18" ry="10" fill="#f43f5e" opacity="0.15" />
            <ellipse cx="270" cy="180" rx="18" ry="10" fill="#f43f5e" opacity="0.15" />
          </g>

          {/* Layer 5: Hair Back / Base */}
          <g id="avatar-hair-base">
            <path
              d="M 95 130 C 90 40, 310 40, 305 130 C 290 80, 110 80, 95 130 Z"
              fill="#334155"
            />
          </g>

          {/* Layer 6: Facial Features (Eyebrows, Eyes, Nose, Mouth) */}
          <AvatarEyebrows eyebrowState={eyebrowState} />
          <AvatarEyes eyeState={eyeState} avatarState={avatarState} />

          {/* Nose */}
          <g id="avatar-nose">
            <path
              d="M 200 152 Q 194 178 200 182 Q 206 182 206 178"
              fill="none"
              stroke="#ea580c"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.65"
            />
          </g>

          {/* Mouth */}
          <AvatarMouth mouthState={mouthState} />

          {/* Friendly Glasses Accent */}
          <g id="avatar-glasses">
            {/* Left Lens Frame */}
            <rect
              x="115"
              y="120"
              width="50"
              height="40"
              rx="12"
              fill="none"
              stroke="#1e293b"
              strokeWidth="3.5"
            />
            {/* Right Lens Frame */}
            <rect
              x="235"
              y="120"
              width="50"
              height="40"
              rx="12"
              fill="none"
              stroke="#1e293b"
              strokeWidth="3.5"
            />
            {/* Glasses Bridge */}
            <path d="M 165 136 Q 200 132 235 136" fill="none" stroke="#1e293b" strokeWidth="3.5" />
            {/* Temple arms */}
            <line x1="98" y1="135" x2="115" y2="135" stroke="#1e293b" strokeWidth="3" />
            <line x1="285" y1="135" x2="302" y2="135" stroke="#1e293b" strokeWidth="3" />
          </g>

          {/* Layer 7: Hair Front Bangs */}
          <g id="avatar-hair-front">
            <path
              d="M 102 110 C 120 70, 190 75, 200 98 C 210 75, 280 70, 298 110 C 275 80, 220 85, 200 102 C 180 85, 125 80, 102 110 Z"
              fill="#1e293b"
            />
          </g>
        </g>
      </svg>
    </div>
  );
};
