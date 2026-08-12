import React from 'react';
import { EyeState, AvatarState } from '../../types/avatar';

interface AvatarEyesProps {
  eyeState: EyeState;
  avatarState: AvatarState;
}

export const AvatarEyes: React.FC<AvatarEyesProps> = ({ eyeState, avatarState }) => {
  const isBlinking = eyeState === 'blink';
  const isThinking = avatarState === 'thinking';

  if (isBlinking) {
    return (
      <g id="eyes-blinking">
        {/* Left Eyelid Curved Line */}
        <path
          d="M 125 142 Q 140 148 155 142"
          fill="none"
          stroke="#2d3748"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Right Eyelid Curved Line */}
        <path
          d="M 245 142 Q 260 148 275 142"
          fill="none"
          stroke="#2d3748"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </g>
    );
  }

  return (
    <g id="eyes-open">
      {/* Left Eye Sclera */}
      <ellipse cx="140" cy="140" rx="16" ry="17" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
      {/* Left Pupil */}
      <circle
        cx={isThinking ? '137' : '140'}
        cy={isThinking ? '137' : '140'}
        r="9"
        fill="#2563eb"
      />
      {/* Left Inner Pupil */}
      <circle cx={isThinking ? '137' : '140'} cy={isThinking ? '137' : '140'} r="4" fill="#0f172a" />
      {/* Left Eye Catchlight */}
      <circle cx={isThinking ? '134' : '137'} cy={isThinking ? '134' : '137'} r="3" fill="#ffffff" />

      {/* Right Eye Sclera */}
      <ellipse cx="260" cy="140" rx="16" ry="17" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
      {/* Right Pupil */}
      <circle
        cx={isThinking ? '257' : '260'}
        cy={isThinking ? '137' : '140'}
        r="9"
        fill="#2563eb"
      />
      {/* Right Inner Pupil */}
      <circle cx={isThinking ? '257' : '260'} cy={isThinking ? '137' : '140'} r="4" fill="#0f172a" />
      {/* Right Eye Catchlight */}
      <circle cx={isThinking ? '254' : '257'} cy={isThinking ? '134' : '137'} r="3" fill="#ffffff" />
    </g>
  );
};
