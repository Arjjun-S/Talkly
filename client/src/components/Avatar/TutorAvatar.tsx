import React from 'react';
import { motion } from 'framer-motion';
import { AvatarState } from '../../types/avatar';
import { Character2D } from '../Character2D/Character2D';

interface TutorAvatarProps {
  avatarState: AvatarState;
  className?: string;
}

export const TutorAvatar: React.FC<TutorAvatarProps> = ({ avatarState, className = '' }) => {
  const isSpeaking = avatarState === 'speaking';
  const expression = avatarState === 'speaking' ? 'talk' : 'idle';

  return (
    <div className={`relative w-full h-full flex items-center justify-center mx-auto select-none ${className}`}>
      {/* Background Soft Glow Aura */}
      <motion.div
        animate={{
          scale: isSpeaking ? [1, 1.06, 1] : 1,
          opacity: isSpeaking ? 0.38 : 0.22,
        }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-2 sm:inset-4 rounded-full bg-gradient-to-tr from-indigo-300 via-sky-200 to-amber-200 blur-3xl pointer-events-none"
      />

      {/* Canonical 2D Character Component (Loaded from /align saved config) */}
      <Character2D
        expression={expression}
        isTalking={isSpeaking}
        className="w-full h-full relative z-10"
      />
    </div>
  );
};

export default TutorAvatar;
