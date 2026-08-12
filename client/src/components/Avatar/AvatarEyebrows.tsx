import React from 'react';
import { EyebrowState } from '../../types/avatar';

interface AvatarEyebrowsProps {
  eyebrowState: EyebrowState;
}

export const AvatarEyebrows: React.FC<AvatarEyebrowsProps> = ({ eyebrowState }) => {
  switch (eyebrowState) {
    case 'raised':
      return (
        <g id="eyebrows-raised">
          {/* Left Eyebrow Raised */}
          <path
            d="M 120 112 Q 140 100 160 110"
            fill="none"
            stroke="#1e293b"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Right Eyebrow Raised */}
          <path
            d="M 240 110 Q 260 100 280 112"
            fill="none"
            stroke="#1e293b"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      );

    case 'thoughtful':
      return (
        <g id="eyebrows-thoughtful">
          {/* Left Eyebrow Slightly Angled */}
          <path
            d="M 120 118 Q 140 110 160 120"
            fill="none"
            stroke="#1e293b"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Right Eyebrow Raised Higher */}
          <path
            d="M 240 108 Q 260 98 280 108"
            fill="none"
            stroke="#1e293b"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      );

    case 'neutral':
    default:
      return (
        <g id="eyebrows-neutral">
          {/* Left Eyebrow */}
          <path
            d="M 122 118 Q 140 112 158 118"
            fill="none"
            stroke="#1e293b"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Right Eyebrow */}
          <path
            d="M 242 118 Q 260 112 278 118"
            fill="none"
            stroke="#1e293b"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      );
  }
};
