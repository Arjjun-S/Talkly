import React, { useEffect, useRef, useCallback, useImperativeHandle, forwardRef, useState } from 'react';
import gsap from 'gsap';
import { getAlignmentConfig, CharacterAlignmentConfig } from '../../utils/alignmentStorage';

export type ExpressionState = 'idle' | 'blink' | 'talk' | 'laugh' | 'surprise';

export interface CharacterRef {
  setExpression: (expr: ExpressionState) => void;
  startTalking: () => void;
  stopTalking: () => void;
  reloadAlignment: () => void;
}

export interface CharacterProps {
  expression?: ExpressionState;
  isTalking?: boolean;
  className?: string;
  alignmentConfig?: CharacterAlignmentConfig; // Optional override config for live alignment editing
  onExpressionComplete?: () => void;
}

export const Character = forwardRef<CharacterRef, CharacterProps>(({
  expression = 'idle',
  isTalking = false,
  className = '',
  alignmentConfig: externalConfig,
  onExpressionComplete,
}, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const faceBodyRef = useRef<HTMLImageElement>(null);
  const eyesWrapperRef = useRef<HTMLDivElement>(null);
  const eyesRef = useRef<HTMLImageElement>(null);
  const eyebrowsWrapperRef = useRef<HTMLDivElement>(null);
  const eyebrowsRef = useRef<HTMLImageElement>(null);
  const mouthWrapperRef = useRef<HTMLDivElement>(null);
  const mouthClosedRef = useRef<HTMLImageElement>(null);
  const mouthTalkingRef = useRef<HTMLImageElement>(null);

  // Active alignment configuration (from props or single source of truth storage)
  const [config, setConfig] = useState<CharacterAlignmentConfig>(externalConfig || getAlignmentConfig());

  // Update internal state when external config prop changes
  useEffect(() => {
    if (externalConfig) {
      setConfig(externalConfig);
    }
  }, [externalConfig]);

  // Internal state refs
  const currentExprRef = useRef<ExpressionState>(expression);
  const talkingRef = useRef<boolean>(isTalking);

  // GSAP animation references
  const idleTlRef = useRef<gsap.core.Timeline | null>(null);
  const blinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const talkTlRef = useRef<gsap.core.Timeline | null>(null);
  const actionTlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    currentExprRef.current = expression;
  }, [expression]);

  useEffect(() => {
    talkingRef.current = isTalking;
  }, [isTalking]);

  // Blink animation (0.08s - 0.15s vertical scale toward closed)
  const triggerBlink = useCallback(() => {
    if (!eyesRef.current) return;
    gsap.timeline()
      .to(eyesRef.current, {
        scaleY: 0.08,
        transformOrigin: '200px 140px',
        duration: 0.09,
        ease: 'power2.in',
      })
      .to(eyesRef.current, {
        scaleY: 1,
        transformOrigin: '200px 140px',
        duration: 0.11,
        ease: 'power2.out',
      });
  }, []);

  // Occasional natural blink loop
  useEffect(() => {
    const scheduleNextBlink = () => {
      const delay = 2800 + Math.random() * 3200;
      blinkTimerRef.current = setTimeout(() => {
        triggerBlink();
        scheduleNextBlink();
      }, delay);
    };

    scheduleNextBlink();

    return () => {
      if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
    };
  }, [triggerBlink]);

  // Master GSAP animation controller
  const runAnimation = useCallback(() => {
    const ctx = gsap.context(() => {
      if (actionTlRef.current) actionTlRef.current.kill();
      if (talkTlRef.current) talkTlRef.current.kill();

      const faceBody = faceBodyRef.current;
      const eyesWrapper = eyesWrapperRef.current;
      const eyes = eyesRef.current;
      const eyebrowsWrapper = eyebrowsWrapperRef.current;
      const mouthClosed = mouthClosedRef.current;
      const mouthTalking = mouthTalkingRef.current;
      const container = containerRef.current;

      if (!faceBody || !eyesWrapper || !eyes || !eyebrowsWrapper || !mouthClosed || !mouthTalking || !container) return;

      // Base idle breathing movement of container
      if (!idleTlRef.current) {
        idleTlRef.current = gsap.timeline({ repeat: -1, yoyo: true })
          .to(container, {
            y: -4,
            duration: 2.4,
            ease: 'sine.inOut',
          });
      }

      const isCurrentlyTalking = talkingRef.current;
      const activeExpr = isCurrentlyTalking ? 'talk' : currentExprRef.current;

      // Read saved base transform configurations
      const cfg = config;

      switch (activeExpr) {
        case 'blink': {
          triggerBlink();
          if (onExpressionComplete) onExpressionComplete();
          break;
        }

        case 'talk': {
          // TALK: Alternate between mouth-closed and mouth-talking with subtle irregular timing
          const talkTl = gsap.timeline({ repeat: -1 });
          talkTl
            .set(mouthClosed, { opacity: 0 })
            .set(mouthTalking, { opacity: 1 })
            .to(mouthTalking, { duration: 0.12 })
            .set(mouthClosed, { opacity: 1 })
            .set(mouthTalking, { opacity: 0 })
            .to(mouthClosed, { duration: 0.16 })
            .set(mouthClosed, { opacity: 0 })
            .set(mouthTalking, { opacity: 1 })
            .to(mouthTalking, { duration: 0.09 })
            .set(mouthClosed, { opacity: 1 })
            .set(mouthTalking, { opacity: 0 })
            .to(mouthClosed, { duration: 0.14 });

          talkTlRef.current = talkTl;

          gsap.to(faceBody, { x: cfg.faceBody.x, y: cfg.faceBody.y, scale: cfg.faceBody.scale, rotation: cfg.faceBody.rotation, duration: 0.3 });
          gsap.to(eyesWrapper, { x: cfg.eyes.x, y: cfg.eyes.y, scale: cfg.eyes.scale, rotation: cfg.eyes.rotation, duration: 0.3 });
          gsap.to(eyebrowsWrapper, { x: cfg.eyebrows.x, y: cfg.eyebrows.y, scale: cfg.eyebrows.scale, rotation: cfg.eyebrows.rotation, duration: 0.3 });
          break;
        }

        case 'surprise': {
          // SURPRISE: Move eyebrows noticeably upward, enlarge eyes slightly relative to base, move body upward
          const surpriseTl = gsap.timeline({
            onComplete: () => {
              if (onExpressionComplete) onExpressionComplete();
            },
          });

          surpriseTl
            .set(mouthClosed, { opacity: 0 })
            .set(mouthTalking, { opacity: 1 })
            .to(container, {
              y: -10,
              duration: 0.3,
              ease: 'back.out(1.5)',
            })
            .to(eyesWrapper, {
              scale: cfg.eyes.scale * 1.18,
              x: cfg.eyes.x,
              y: cfg.eyes.y,
              rotation: cfg.eyes.rotation,
              transformOrigin: '200px 140px',
              duration: 0.25,
              ease: 'back.out(1.5)',
            }, '<')
            .to(eyebrowsWrapper, {
              y: cfg.eyebrows.y - 10,
              x: cfg.eyebrows.x,
              scale: cfg.eyebrows.scale,
              rotation: cfg.eyebrows.rotation,
              transformOrigin: '200px 118px',
              duration: 0.25,
              ease: 'back.out(1.5)',
            }, '<')
            .to({}, { duration: 1.0 }) // Hold briefly
            .to(container, {
              y: 0,
              duration: 0.4,
              ease: 'power2.inOut',
            })
            .to(eyesWrapper, {
              scale: cfg.eyes.scale,
              x: cfg.eyes.x,
              y: cfg.eyes.y,
              rotation: cfg.eyes.rotation,
              transformOrigin: '200px 140px',
              duration: 0.35,
              ease: 'power2.inOut',
            }, '<')
            .to(eyebrowsWrapper, {
              y: cfg.eyebrows.y,
              x: cfg.eyebrows.x,
              scale: cfg.eyebrows.scale,
              rotation: cfg.eyebrows.rotation,
              transformOrigin: '200px 118px',
              duration: 0.35,
              ease: 'power2.inOut',
            }, '<')
            .set(mouthClosed, { opacity: 1 })
            .set(mouthTalking, { opacity: 0 });

          actionTlRef.current = surpriseTl;
          break;
        }

        case 'laugh': {
          // SLIGHT_LAUGH: Small face/body bounce, cheerful eye squint, eyebrows move slightly upward, show mouth_talking
          const laughTl = gsap.timeline({
            onComplete: () => {
              if (onExpressionComplete) onExpressionComplete();
            },
          });

          laughTl
            .set(mouthClosed, { opacity: 0 })
            .set(mouthTalking, { opacity: 1 })
            .to(eyes, {
              scaleY: 0.75,
              transformOrigin: '200px 140px',
              duration: 0.15,
              ease: 'power2.out',
            })
            .to(eyebrowsWrapper, {
              y: cfg.eyebrows.y - 4,
              x: cfg.eyebrows.x,
              scale: cfg.eyebrows.scale,
              rotation: cfg.eyebrows.rotation,
              transformOrigin: '200px 118px',
              duration: 0.15,
              ease: 'power2.out',
            }, '<')
            .to(faceBody, {
              y: cfg.faceBody.y - 5,
              duration: 0.08,
              repeat: 5,
              yoyo: true,
              ease: 'sine.inOut',
            }, '<')
            .to({}, { duration: 0.5 })
            .to(eyes, {
              scaleY: 1,
              transformOrigin: '200px 140px',
              duration: 0.25,
              ease: 'power2.out',
            })
            .to(eyebrowsWrapper, {
              y: cfg.eyebrows.y,
              x: cfg.eyebrows.x,
              scale: cfg.eyebrows.scale,
              rotation: cfg.eyebrows.rotation,
              transformOrigin: '200px 118px',
              duration: 0.25,
              ease: 'power2.out',
            }, '<')
            .to(faceBody, {
              y: cfg.faceBody.y,
              duration: 0.25,
              ease: 'power2.out',
            }, '<')
            .set(mouthClosed, { opacity: 1 })
            .set(mouthTalking, { opacity: 0 });

          actionTlRef.current = laughTl;
          break;
        }

        case 'idle':
        default: {
          // RETURN_TO_IDLE: Restore exact saved base transform values
          gsap.to(mouthClosed, { opacity: 1, duration: 0.2 });
          gsap.to(mouthTalking, { opacity: 0, duration: 0.2 });
          gsap.to(faceBody, {
            x: cfg.faceBody.x,
            y: cfg.faceBody.y,
            scale: cfg.faceBody.scale,
            rotation: cfg.faceBody.rotation,
            duration: 0.35,
            ease: 'power2.out',
          });
          gsap.to(eyesWrapper, {
            scale: cfg.eyes.scale,
            x: cfg.eyes.x,
            y: cfg.eyes.y,
            rotation: cfg.eyes.rotation,
            transformOrigin: '200px 140px',
            duration: 0.35,
            ease: 'power2.out',
          });
          gsap.to(eyebrowsWrapper, {
            scale: cfg.eyebrows.scale,
            x: cfg.eyebrows.x,
            y: cfg.eyebrows.y,
            rotation: cfg.eyebrows.rotation,
            transformOrigin: '200px 118px',
            duration: 0.35,
            ease: 'power2.out',
          });
          gsap.to(eyes, {
            scaleY: 1,
            transformOrigin: '200px 140px',
            duration: 0.35,
            ease: 'power2.out',
          });
          break;
        }
      }
    }, containerRef);

    return () => ctx.revert();
  }, [triggerBlink, config, onExpressionComplete]);

  useEffect(() => {
    runAnimation();
  }, [expression, isTalking, config, runAnimation]);

  useImperativeHandle(ref, () => ({
    setExpression: (expr: ExpressionState) => {
      currentExprRef.current = expr;
      if (expr !== 'talk') talkingRef.current = false;
      runAnimation();
    },
    startTalking: () => {
      talkingRef.current = true;
      runAnimation();
    },
    stopTalking: () => {
      talkingRef.current = false;
      currentExprRef.current = 'idle';
      runAnimation();
    },
    reloadAlignment: () => {
      setConfig(getAlignmentConfig());
    },
  }));

  const cfg = config;

  return (
    <div
      ref={containerRef}
      className={`relative w-full max-w-[360px] aspect-square select-none overflow-hidden ${className}`}
      aria-label="Animated 2D Character"
    >
      {/* Layer 1: face-body.svg (#face_body) */}
      <div
        className="absolute inset-0 w-full h-full pointer-events-none z-10 flex items-center justify-center"
        style={{
          transformOrigin: '200px 200px',
          transform: `translate(${cfg.faceBody.x}px, ${cfg.faceBody.y}px) scale(${cfg.faceBody.scale}) rotate(${cfg.faceBody.rotation}deg)`,
        }}
      >
        <img
          ref={faceBodyRef}
          id="face_body"
          src="/character/face-body.svg"
          alt="Face Body Base"
          className="w-full h-full object-contain pointer-events-none"
        />
      </div>

      {/* Layer 2: Eyes Wrapper & eyes.svg (#eyes) */}
      <div
        ref={eyesWrapperRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-20 flex items-center justify-center"
        style={{
          transformOrigin: '200px 140px',
          transform: `translate(${cfg.eyes.x}px, ${cfg.eyes.y}px) scale(${cfg.eyes.scale}) rotate(${cfg.eyes.rotation}deg)`,
        }}
      >
        <img
          ref={eyesRef}
          id="eyes"
          src="/character/eyes.svg"
          alt="Eyes Group"
          className="w-full h-full object-contain pointer-events-none"
        />
      </div>

      {/* Layer 3: Eyebrows Wrapper & eyebrows.svg (#eyebrows) */}
      <div
        ref={eyebrowsWrapperRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-25 flex items-center justify-center"
        style={{
          transformOrigin: '200px 118px',
          transform: `translate(${cfg.eyebrows.x}px, ${cfg.eyebrows.y}px) scale(${cfg.eyebrows.scale}) rotate(${cfg.eyebrows.rotation}deg)`,
        }}
      >
        <img
          ref={eyebrowsRef}
          id="eyebrows"
          src="/character/eyebrows.svg"
          alt="Eyebrows Group"
          className="w-full h-full object-contain pointer-events-none"
        />
      </div>

      {/* Layer 4 & 5: Mouth Wrapper, mouth-closed.svg & mouth-talking.svg */}
      <div
        ref={mouthWrapperRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-30 flex items-center justify-center"
        style={{
          transformOrigin: '200px 218px',
        }}
      >
        {/* Closed Mouth */}
        <div
          className="absolute inset-0 w-full h-full flex items-center justify-center"
          style={{
            transformOrigin: '200px 218px',
            transform: `translate(${cfg.mouthClosed.x}px, ${cfg.mouthClosed.y}px) scale(${cfg.mouthClosed.scale}) rotate(${cfg.mouthClosed.rotation}deg)`,
          }}
        >
          <img
            ref={mouthClosedRef}
            id="mouth_closed"
            src="/character/mouth-closed.svg"
            alt="Mouth Closed"
            className="w-full h-full object-contain pointer-events-none"
          />
        </div>

        {/* Talking Mouth */}
        <div
          className="absolute inset-0 w-full h-full flex items-center justify-center"
          style={{
            transformOrigin: '200px 218px',
            transform: `translate(${cfg.mouthTalking.x}px, ${cfg.mouthTalking.y}px) scale(${cfg.mouthTalking.scale}) rotate(${cfg.mouthTalking.rotation}deg)`,
          }}
        >
          <img
            ref={mouthTalkingRef}
            id="mouth_talking"
            src="/character/mouth-talking.svg"
            alt="Mouth Talking"
            className="w-full h-full object-contain pointer-events-none opacity-0"
          />
        </div>
      </div>
    </div>
  );
});

Character.displayName = 'Character';

export default Character;
