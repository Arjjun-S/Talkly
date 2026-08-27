import React from 'react';
import { motion } from 'framer-motion';
import { AvatarState } from '../../types/avatar';
import { Character2D } from '../Character2D/Character2D';

interface TutorAvatarProps {
  avatarState: AvatarState;
}

export const TutorAvatar: React.FC<TutorAvatarProps> = ({ avatarState }) => {
  const isSpeaking = avatarState === 'speaking';
  const expression = avatarState === 'speaking' ? 'talk' : 'idle';

  return (
    <div className="relative w-full max-w-[340px] aspect-square flex items-center justify-center mx-auto">
      {/* Background Soft Glow Aura */}
      <motion.div
        animate={{
          scale: isSpeaking ? [1, 1.05, 1] : 1,
          opacity: isSpeaking ? 0.35 : 0.2,
        }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-4 rounded-full bg-gradient-to-tr from-indigo-300 via-sky-200 to-purple-300 blur-2xl pointer-events-none"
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
