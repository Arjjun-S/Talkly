import React from 'react';
import { MouthState } from '../../types/avatar';

interface AvatarMouthProps {
  mouthState: MouthState;
}

export const AvatarMouth: React.FC<AvatarMouthProps> = ({ mouthState }) => {
  switch (mouthState) {
    case 'smile':
      return (
        <g id="mouth-smile">
          <path
            d="M 170 215 Q 200 240 230 215"
            fill="none"
            stroke="#1e293b"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      );

    case 'slightly-open':
      return (
        <g id="mouth-slightly-open">
          <ellipse cx="200" cy="218" rx="14" ry="8" fill="#475569" />
          <path d="M 188 214 Q 200 218 212 214" fill="#ffffff" />
        </g>
      );

    case 'speaking-1':
      return (
        <g id="mouth-speaking-1">
          <path
            d="M 175 215 Q 200 232 225 215 C 220 226 205 232 200 232 C 195 232 180 226 175 215 Z"
            fill="#e11d48"
            stroke="#9f1239"
            strokeWidth="1.5"
          />
          {/* Teeth preview */}
          <path d="M 182 216 Q 200 220 218 216 Z" fill="#ffffff" />
        </g>
      );

    case 'speaking-2':
      return (
        <g id="mouth-speaking-2">
          <ellipse cx="200" cy="220" rx="16" ry="14" fill="#9f1239" />
          <ellipse cx="200" cy="214" rx="12" ry="4" fill="#ffffff" />
          <path d="M 190 228 Q 200 224 210 228" fill="#fb7185" />
        </g>
      );

    case 'speaking-3':
      return (
        <g id="mouth-speaking-3">
          <circle cx="200" cy="220" r="13" fill="#be123c" />
          <circle cx="200" cy="220" r="9" fill="#4c0519" />
        </g>
      );

    case 'neutral':
    default:
      return (
        <g id="mouth-neutral">
          <path
            d="M 175 218 Q 200 224 225 218"
            fill="none"
            stroke="#1e293b"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>
      );
  }
};
