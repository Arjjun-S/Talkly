import { useState, useEffect, useRef } from 'react';
import { AvatarState, MouthState, EyeState, EyebrowState } from '../types/avatar';

export function useAvatarAnimation(avatarState: AvatarState) {
  const [mouthState, setMouthState] = useState<MouthState>('neutral');
  const [eyeState, setEyeState] = useState<EyeState>('open');
  const [eyebrowState, setEyebrowState] = useState<EyebrowState>('neutral');

  // Mouth animation loop while speaking
  useEffect(() => {
    if (avatarState !== 'speaking') {
      if (avatarState === 'listening') {
        setMouthState('smile');
        setEyebrowState('neutral');
      } else if (avatarState === 'thinking') {
        setMouthState('slightly-open');
        setEyebrowState('thoughtful');
      } else {
        setMouthState('neutral');
        setEyebrowState('neutral');
      }
      return;
    }

    // Speaking state mouth cycling
    const mouthSequence: MouthState[] = [
      'speaking-1',
      'speaking-2',
      'speaking-3',
      'speaking-2',
      'speaking-1',
      'slightly-open',
    ];
    let step = 0;

    const interval = setInterval(() => {
      // Add slight randomized timing variation for natural lip sync
      step = (step + 1) % mouthSequence.length;
      setMouthState(mouthSequence[step]);

      // Occasional raised eyebrows while speaking questions
      if (Math.random() < 0.2) {
        setEyebrowState('raised');
      } else if (Math.random() < 0.1) {
        setEyebrowState('thoughtful');
      } else {
        setEyebrowState('neutral');
      }
    }, 140);

    return () => {
      clearInterval(interval);
      setMouthState('neutral');
      setEyebrowState('neutral');
    };
  }, [avatarState]);

  // Natural Eye Blinking animation
  useEffect(() => {
    let blinkTimeout: ReturnType<typeof setTimeout>;
    let openTimeout: ReturnType<typeof setTimeout>;

    const triggerBlink = () => {
      setEyeState('blink');
      // Blink duration 150ms
      openTimeout = setTimeout(() => {
        setEyeState('open');
        // Schedule next blink in 2.5 to 5.5 seconds
        const nextBlinkDelay = 2500 + Math.random() * 3000;
        blinkTimeout = setTimeout(triggerBlink, nextBlinkDelay);
      }, 150);
    };

    // Initial blink schedule
    blinkTimeout = setTimeout(triggerBlink, 3000);

    return () => {
      clearTimeout(blinkTimeout);
      clearTimeout(openTimeout);
    };
  }, []);

  return {
    mouthState,
    eyeState,
    eyebrowState,
  };
}
