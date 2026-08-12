export type AvatarState =
  | 'idle'
  | 'speaking'
  | 'listening'
  | 'thinking';

export type MouthState =
  | 'neutral'
  | 'slightly-open'
  | 'speaking-1'
  | 'speaking-2'
  | 'speaking-3'
  | 'smile';

export type EyeState = 'open' | 'blink';

export type EyebrowState = 'neutral' | 'raised' | 'thoughtful';
