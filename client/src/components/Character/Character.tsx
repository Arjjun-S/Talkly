import React, { useEffect, useRef, useCallback, useImperativeHandle, forwardRef, useState } from 'react';
import gsap from 'gsap';
import { getAlignmentConfig, CharacterAlignmentConfig, AssetLayerKey } from '../../utils/alignmentStorage';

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
  alignmentConfig?: CharacterAlignmentConfig; // Live alignment config override for editor
  visibleLayers?: Record<AssetLayerKey, boolean>; // Layer visibility override for editor
  selectedLayer?: AssetLayerKey; // Highlights selected layer in editor
  layerZIndices?: Record<AssetLayerKey, number>; // Dynamic z-index overrides for editor
  onExpressionComplete?: () => void;
}

const DEFAULT_Z_INDICES: Record<AssetLayerKey, number> = {
  faceBody: 10,
  eyes: 20,
  eyebrows: 25,
  mouthClosed: 30,
  mouthTalking: 31,
};

const DEFAULT_VISIBILITY: Record<AssetLayerKey, boolean> = {
  faceBody: true,
  eyes: true,
  eyebrows: true,
  mouthClosed: true,
  mouthTalking: false,
};

export const Character = forwardRef<CharacterRef, CharacterProps>(({
  expression = 'idle',
  isTalking = false,
  className = '',
  alignmentConfig: externalConfig,
  visibleLayers: externalVisibility,
  selectedLayer,
  layerZIndices: externalZIndices,
  onExpressionComplete,
}, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const faceBodyRef = useRef<HTMLDivElement>(null);
  const eyesWrapperRef = useRef<HTMLDivElement>(null);
  const eyesRef = useRef<HTMLImageElement>(null);
  const eyebrowsWrapperRef = useRef<HTMLDivElement>(null);
  const eyebrowsRef = useRef<HTMLImageElement>(null);
  const mouthClosedRef = useRef<HTMLDivElement>(null);
  const mouthTalkingRef = useRef<HTMLDivElement>(null);

  // Single Source of Truth Alignment Config
  const [config, setConfig] = useState<CharacterAlignmentConfig>(externalConfig || getAlignmentConfig());

  // Reload config when external prop changes or component updates
  useEffect(() => {
    if (externalConfig) {
      setConfig(externalConfig);
    } else {
      setConfig(getAlignmentConfig());
    }
  }, [externalConfig]);

  // Internal animation state refs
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

  // Blink animation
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

      const cfg = config;

      switch (activeExpr) {
        case 'blink': {
          triggerBlink();
          if (onExpressionComplete) onExpressionComplete();
          break;
        }

        case 'talk': {
          // TALK: Alternate visibility between mouth-closed and mouth-talking
          const talkTl = gsap.timeline({ repeat: -1 });
          talkTl
            .set(mouthClosed, { display: 'none' })
            .set(mouthTalking, { display: 'block' })
            .to(mouthTalking, { duration: 0.12 })
            .set(mouthClosed, { display: 'block' })
            .set(mouthTalking, { display: 'none' })
            .to(mouthClosed, { duration: 0.16 })
            .set(mouthClosed, { display: 'none' })
            .set(mouthTalking, { display: 'block' })
            .to(mouthTalking, { duration: 0.09 })
            .set(mouthClosed, { display: 'block' })
            .set(mouthTalking, { display: 'none' })
            .to(mouthClosed, { duration: 0.14 });

          talkTlRef.current = talkTl;

          gsap.to(faceBody, {
            x: cfg.faceBody.x,
            y: cfg.faceBody.y,
            scale: cfg.faceBody.scale,
            rotation: cfg.faceBody.rotation,
            duration: 0.3,
          });
          gsap.to(eyesWrapper, {
            x: cfg.eyes.x,
            y: cfg.eyes.y,
            scale: cfg.eyes.scale,
            rotation: cfg.eyes.rotation,
            duration: 0.3,
          });
          gsap.to(eyebrowsWrapper, {
            x: cfg.eyebrows.x,
            y: cfg.eyebrows.y,
            scale: cfg.eyebrows.scale,
            rotation: cfg.eyebrows.rotation,
            duration: 0.3,
          });
          break;
        }

        case 'surprise': {
          // SURPRISE: Move eyebrows noticeably upward, enlarge eyes slightly relative to base
          const surpriseTl = gsap.timeline({
            onComplete: () => {
              if (onExpressionComplete) onExpressionComplete();
            },
          });

          surpriseTl
            .set(mouthClosed, { display: 'none' })
            .set(mouthTalking, { display: 'block' })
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
            .to({}, { duration: 1.0 })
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
            .set(mouthClosed, { display: 'block' })
            .set(mouthTalking, { display: 'none' });

          actionTlRef.current = surpriseTl;
          break;
        }

        case 'laugh': {
          // SLIGHT_LAUGH: Small face bounce, cheerful eye squint, eyebrows move slightly upward
          const laughTl = gsap.timeline({
            onComplete: () => {
              if (onExpressionComplete) onExpressionComplete();
            },
          });

          laughTl
            .set(mouthClosed, { display: 'none' })
            .set(mouthTalking, { display: 'block' })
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
            .set(mouthClosed, { display: 'block' })
            .set(mouthTalking, { display: 'none' });

          actionTlRef.current = laughTl;
          break;
        }

        case 'idle':
        default: {
          // RETURN_TO_IDLE: Restore exact saved base transforms
          gsap.to(mouthClosed, { display: 'block', duration: 0.1 });
          gsap.to(mouthTalking, { display: 'none', duration: 0.1 });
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
    // Only run GSAP expression loop if external visibility override is NOT present (i.e. normal app mode)
    if (!externalVisibility) {
      runAnimation();
    }
  }, [expression, isTalking, config, externalVisibility, runAnimation]);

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
  const zIndices = externalZIndices || DEFAULT_Z_INDICES;
  const visibility = externalVisibility || DEFAULT_VISIBILITY;

  return (
    <div
      ref={containerRef}
      className={`relative w-full max-w-[400px] aspect-square select-none overflow-hidden ${className}`}
      aria-label="Animated 2D Character"
    >
      {/* Layer 1: Face & Body (face-body.svg) */}
      <div
        ref={faceBodyRef}
        id="face_body"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: zIndices.faceBody,
          display: visibility.faceBody ? 'block' : 'none',
          transform: `translate(${cfg.faceBody.x}px, ${cfg.faceBody.y}px) scale(${cfg.faceBody.scale}) rotate(${cfg.faceBody.rotation}deg)`,
          transformOrigin: '200px 200px',
        }}
        className={selectedLayer === 'faceBody' ? 'ring-2 ring-indigo-400 ring-dashed rounded-xl' : ''}
      >
        <img
          src="/character/face-body.svg"
          alt="Face Body Base"
          className="w-full h-full object-contain pointer-events-none"
        />
      </div>

      {/* Layer 2: Eyes (eyes.svg) */}
      <div
        ref={eyesWrapperRef}
        id="eyes"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: zIndices.eyes,
          display: visibility.eyes ? 'block' : 'none',
          transform: `translate(${cfg.eyes.x}px, ${cfg.eyes.y}px) scale(${cfg.eyes.scale}) rotate(${cfg.eyes.rotation}deg)`,
          transformOrigin: '200px 140px',
        }}
        className={selectedLayer === 'eyes' ? 'ring-2 ring-indigo-400 ring-dashed rounded-xl' : ''}
      >
        <img
          ref={eyesRef}
          src="/character/eyes.svg"
          alt="Eyes Group"
          className="w-full h-full object-contain pointer-events-none"
        />
      </div>

      {/* Layer 3: Eyebrows (eyebrows.svg) */}
      <div
        ref={eyebrowsWrapperRef}
        id="eyebrows"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: zIndices.eyebrows,
          display: visibility.eyebrows ? 'block' : 'none',
          transform: `translate(${cfg.eyebrows.x}px, ${cfg.eyebrows.y}px) scale(${cfg.eyebrows.scale}) rotate(${cfg.eyebrows.rotation}deg)`,
          transformOrigin: '200px 118px',
        }}
        className={selectedLayer === 'eyebrows' ? 'ring-2 ring-indigo-400 ring-dashed rounded-xl' : ''}
      >
        <img
          ref={eyebrowsRef}
          src="/character/eyebrows.svg"
          alt="Eyebrows Group"
          className="w-full h-full object-contain pointer-events-none"
        />
      </div>

      {/* Layer 4: Closed Mouth (mouth-closed.svg) */}
      <div
        ref={mouthClosedRef}
        id="mouth_closed"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: zIndices.mouthClosed,
          display: visibility.mouthClosed ? 'block' : 'none',
          transform: `translate(${cfg.mouthClosed.x}px, ${cfg.mouthClosed.y}px) scale(${cfg.mouthClosed.scale}) rotate(${cfg.mouthClosed.rotation}deg)`,
          transformOrigin: '200px 218px',
        }}
        className={selectedLayer === 'mouthClosed' ? 'ring-2 ring-indigo-400 ring-dashed rounded-xl' : ''}
      >
        <img
          src="/character/mouth-closed.svg"
          alt="Mouth Closed"
          className="w-full h-full object-contain pointer-events-none"
        />
      </div>

      {/* Layer 5: Talking Mouth (mouth-talking.svg) */}
      <div
        ref={mouthTalkingRef}
        id="mouth_talking"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: zIndices.mouthTalking,
          display: visibility.mouthTalking ? 'block' : 'none',
          transform: `translate(${cfg.mouthTalking.x}px, ${cfg.mouthTalking.y}px) scale(${cfg.mouthTalking.scale}) rotate(${cfg.mouthTalking.rotation}deg)`,
          transformOrigin: '200px 218px',
        }}
        className={selectedLayer === 'mouthTalking' ? 'ring-2 ring-indigo-400 ring-dashed rounded-xl' : ''}
      >
        <img
          src="/character/mouth-talking.svg"
          alt="Mouth Talking"
          className="w-full h-full object-contain pointer-events-none"
        />
      </div>
    </div>
  );
});

Character.displayName = 'Character';

export default Character;
