export interface ConversationTurn {
  id: string;
  speaker: 'user' | 'tutor';
  text: string;
  timestamp: number;
}

export interface Correction {
  original: string;
  corrected: string;
  type: 'grammar' | 'vocabulary' | 'naturalness' | 'fluency';
  explanation: string;
}

export interface TutorResponse {
  reply: string;
  should_continue: boolean;
  corrections: Correction[];
}

export type ConversationState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'review';

export type AppPhase = 'video-call' | 'review';
