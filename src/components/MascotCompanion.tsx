import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import type { MascotFetchRequest, MascotPose } from '../types/atlas';
import {
  clampFetchPosition,
  clampMascotPosition,
  computeCurvedDragWaypoints,
  computeMascotMotionStyle,
  pickSafeWanderSpot,
  type MascotMotionStyle,
  type Point2D,
} from '../utils/mascotPhysics';

interface MascotCompanionProps {
  pose: MascotPose;
  tip: string | null;
  paused: boolean;
  fetchRequest?: MascotFetchRequest | null;
  onTogglePause: () => void;
  onDismissTip: () => void;
  onWakeFromIdle?: () => void;
  onIdleSleep?: () => void;
  onFetchComplete?: (pose: MascotPose, tip?: string) => void;
  onPetPuppy?: () => void;
}

type PuppySpriteKey = 'run' | 'excited' | 'sit';

/**
 * Exact 3 transparent-cutout Yellow Labrador Puppy illustrations:
 * - run: side-view trotting/running puppy facing right (scaleX(-1) flips left)
 * - excited: jumping, celebrating puppy with raised paw & sparkles
 * - sit: calm sitting puppy facing slightly forward
 */
const PUPPY_SPRITES: Record<
  PuppySpriteKey,
  { src: string; alt: string; width: number; height: number }
> = {
  run: {
    src: '/assets/aistudio/image_bee31535.png',
    alt: 'Yellow Labrador puppy running joyfully across the screen',
    width: 112,
    height: 112,
  },
  excited: {
    src: '/assets/aistudio/image_d010fa03.png',
    alt: 'Yellow Labrador puppy jumping and celebrating',
    width: 114,
    height: 114,
  },
  sit: {
    src: '/assets/aistudio/image_067654ff.png',
    alt: 'Yellow Labrador puppy sitting calmly and listening',
    width: 102,
    height: 102,
  },
};

const POSE_FRIENDLY_NAME: Record<MascotPose, string> = {
  peeking: 'Atlas Pup',
  pulling: 'Fetching Into Place',
  pointing: 'Guiding Tip',
  holding: 'Saved Note',
  curious: 'On My Way',
  alert: 'Heads Up',
  celebrating: 'Woof! Done!',
  resting: 'Resting',
};

type RoamMode = 'idle' | 'walking' | 'pulling' | 'celebrating' | 'resting';

function mapPoseToSprite(
  effectivePose: MascotPose,
  roamMode: RoamMode,
  pettingExcited: boolean,
): PuppySpriteKey {
  if (pettingExcited || effectivePose === 'celebrating' || roamMode === 'celebrating') {
    return 'excited';
  }
  if (
    roamMode === 'walking' ||
    roamMode === 'pulling' ||
    effectivePose === 'curious' ||
    effectivePose === 'pulling'
  ) {
    return 'run';
  }
  return 'sit';
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const MascotCompanion: React.FC<MascotCompanionProps> = ({
  pose,
  tip,
  paused,
  fetchRequest,
  onTogglePause,
  onDismissTip,
  onWakeFromIdle,
  onIdleSleep,
  onFetchComplete,
  onPetPuppy,
}) => {
  const [isIdleSleeping, setIsIdleSleeping] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [pettingExcited, setPettingExcited] = useState(false);
  const [roamPoseOverride, setRoamPoseOverride] = useState<MascotPose | null>(null);
  const [activeRoamMode, setActiveRoamMode] = useState<RoamMode>('idle');
  const [ghostLabel, setGhostLabel] = useState<string | null>(null);
  const [arrivalHalo, setArrivalHalo] = useState<Point2D | null>(null);

  const [position, setPosition] = useState<Point2D>(() => {
    if (typeof window === 'undefined') return { x: 1200, y: 740 };
    return clampMascotPosition(
      window.innerWidth - 132,
      window.innerHeight - 134,
      window.innerWidth,
      window.innerHeight,
      114,
      114,
    );
  });

  const [motionStyle, setMotionStyle] = useState<MascotMotionStyle>(() =>
    computeMascotMotionStyle(0, 'idle', 0, 'right'),
  );

  // Refs for smooth 60fps requestAnimationFrame motion without stale closures
  const posRef = useRef<Point2D>(position);
  const facingRef = useRef<'left' | 'right'>('right');
  const rafRef = useRef<number | null>(null);
  const activeFetchIdRef = useRef<number>(0);
  const isBusyFetchingRef = useRef<boolean>(false);
  const lastHandledFetchIdRef = useRef<number>(0);
  const petTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelAnimation = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  // Smoothly animate puppy along a sequence of waypoints using requestAnimationFrame
  const animateAlongPath = (
    waypoints: Point2D[],
    durationMs: number,
    mode: RoamMode,
    cycles: number,
  ): Promise<void> => {
    return new Promise((resolve) => {
      cancelAnimation();
      setActiveRoamMode(mode);

      if (waypoints.length < 2 || durationMs <= 0 || getPrefersReducedMotion()) {
        const finalPt = waypoints[waypoints.length - 1] ?? posRef.current;
        posRef.current = finalPt;
        setPosition(finalPt);
        setActiveRoamMode(mode === 'celebrating' ? 'celebrating' : 'idle');
        setMotionStyle(computeMascotMotionStyle(0, 'idle', 0, facingRef.current));
        resolve();
        return;
      }

      const startTime = performance.now();
      const totalSegments = waypoints.length - 1;

      const step = (now: number) => {
        const rawT = Math.max(0, Math.min(1, (now - startTime) / durationMs));
        const eased = easeInOutCubic(rawT);
        const scaled = eased * totalSegments;
        const segIdx = Math.max(0, Math.min(totalSegments - 1, Math.floor(scaled)));
        const localT = Math.max(0, Math.min(1, scaled - segIdx));

        const p0 = waypoints[segIdx];
        const p1 = waypoints[segIdx + 1];
        if (!p0 || !p1) {
          rafRef.current = null;
          setActiveRoamMode('idle');
          resolve();
          return;
        }
        const nextX = p0.x + (p1.x - p0.x) * localT;
        const nextY = p0.y + (p1.y - p0.y) * localT;
        const dx = nextX - posRef.current.x;

        posRef.current = { x: nextX, y: nextY };
        const style = computeMascotMotionStyle(
          dx * 14,
          mode,
          (rawT * cycles) % 1,
          facingRef.current,
        );
        facingRef.current = style.facing;

        setPosition({ x: Math.round(nextX), y: Math.round(nextY) });
        setMotionStyle(style);

        if (rawT < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rafRef.current = null;
          const nextMode: RoamMode = mode === 'celebrating' ? 'celebrating' : 'idle';
          setActiveRoamMode(nextMode);
          setMotionStyle(computeMascotMotionStyle(0, nextMode, 0, facingRef.current));
          resolve();
        }
      };

      rafRef.current = requestAnimationFrame(step);
    });
  };

  // Keep puppy inside viewport bounds on window resize
  useEffect(() => {
    const handleResize = () => {
      const clamped = clampMascotPosition(
        posRef.current.x,
        posRef.current.y,
        window.innerWidth,
        window.innerHeight,
        114,
        114,
      );
      posRef.current = clamped;
      setPosition(clamped);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Calmly rest after ~75 seconds of user inactivity; wake immediately on activity
  useEffect(() => {
    if (paused) return;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const resetIdleTimer = () => {
      if (isIdleSleeping) {
        setIsIdleSleeping(false);
        setActiveRoamMode('idle');
        onWakeFromIdle?.();
      }
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        if (!isBusyFetchingRef.current) {
          setIsIdleSleeping(true);
          setActiveRoamMode('resting');
          setMotionStyle(computeMascotMotionStyle(0, 'resting', 0, facingRef.current));
          onIdleSleep?.();
        }
      }, 75_000);
    };

    const events: Array<keyof WindowEventMap> = [
      'mousemove',
      'keydown',
      'click',
      'scroll',
      'touchstart',
    ];
    events.forEach((evt) => window.addEventListener(evt, resetIdleTimer, { passive: true }));
    resetIdleTimer();

    return () => {
      if (timer) clearTimeout(timer);
      events.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
    };
  }, [paused, isIdleSleeping, onIdleSleep, onWakeFromIdle]);

  // Autonomous free roaming between safe peripheral spots when idle and awake
  useEffect(() => {
    if (paused || isIdleSleeping || getPrefersReducedMotion()) {
      return;
    }

    const interval = setInterval(() => {
      if (isBusyFetchingRef.current) return;
      const target = pickSafeWanderSpot(
        posRef.current,
        window.innerWidth,
        window.innerHeight,
      );
      const dist = Math.hypot(target.x - posRef.current.x, target.y - posRef.current.y);
      const duration = Math.min(2200, Math.max(950, Math.round(dist * 2.1)));

      setRoamPoseOverride('curious');
      animateAlongPath(
        [posRef.current, target],
        duration,
        'walking',
        Math.max(2, Math.round(dist / 95)),
      ).then(() => {
        if (!isBusyFetchingRef.current) {
          setRoamPoseOverride(null);
          setActiveRoamMode('idle');
          setMotionStyle(computeMascotMotionStyle(0, 'idle', 0, facingRef.current));
        }
      });
    }, 11_000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, isIdleSleeping]);

  // Pause transition -> sit quietly in resting state
  useEffect(() => {
    if (paused) {
      cancelAnimation();
      isBusyFetchingRef.current = false;
      setGhostLabel(null);
      setRoamPoseOverride(null);
      setActiveRoamMode('resting');
      setMotionStyle(computeMascotMotionStyle(0, 'resting', 0, facingRef.current));
    } else {
      setActiveRoamMode('idle');
      setMotionStyle(computeMascotMotionStyle(0, 'idle', 0, facingRef.current));
    }
  }, [paused]);

  // Execute Grab & Drag Fetch choreography whenever fetchRequest updates
  useEffect(() => {
    if (!fetchRequest || paused) return;
    if (fetchRequest.id === lastHandledFetchIdRef.current) return;
    lastHandledFetchIdRef.current = fetchRequest.id;

    const taskId = fetchRequest.id;
    activeFetchIdRef.current = taskId;
    isBusyFetchingRef.current = true;
    setIsIdleSleeping(false);

    const runFetchSequence = async () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const rawStart: Point2D = {
        x: fetchRequest.startRect.left + fetchRequest.startRect.width / 2 - 54,
        y: fetchRequest.startRect.top + fetchRequest.startRect.height / 2 - 46,
      };
      const startPt = clampFetchPosition(rawStart.x, rawStart.y, vw, vh, 114, 114);

      let destEl: HTMLElement | null = null;
      let rawDest: Point2D;
      if (fetchRequest.destSelector) {
        destEl = document.querySelector<HTMLElement>(fetchRequest.destSelector);
      }
      if (destEl) {
        const dRect = destEl.getBoundingClientRect();
        const elDest = {
          x: dRect.left + dRect.width / 2 - 54,
          y: dRect.top + dRect.height / 2 - 42,
        };
        const isSameSpot = Math.hypot(elDest.x - startPt.x, elDest.y - startPt.y) < 28;
        if (isSameSpot && fetchRequest.destPoint) {
          rawDest = { x: fetchRequest.destPoint.x - 54, y: fetchRequest.destPoint.y - 46 };
        } else if (isSameSpot) {
          const pullShift = startPt.x > vw * 0.5 ? -135 : 135;
          rawDest = { x: startPt.x + pullShift, y: Math.min(vh - 150, startPt.y + 42) };
        } else {
          rawDest = elDest;
        }
      } else if (fetchRequest.destPoint) {
        rawDest = { x: fetchRequest.destPoint.x - 54, y: fetchRequest.destPoint.y - 46 };
      } else {
        const pullShift = startPt.x > vw * 0.5 ? -140 : 140;
        rawDest = { x: startPt.x + pullShift, y: Math.min(vh - 150, startPt.y + 30) };
      }
      const destPt = clampFetchPosition(rawDest.x, rawDest.y, vw, vh, 114, 114);

      if (getPrefersReducedMotion()) {
        const settled = clampMascotPosition(destPt.x, Math.max(destPt.y, 84), vw, vh, 114, 114);
        posRef.current = settled;
        setPosition(settled);
        if (destEl) {
          destEl.classList.remove('mascot-drop-pulse');
          void destEl.offsetWidth;
          destEl.classList.add('mascot-drop-pulse');
        }
        fetchRequest.onArrive?.();
        onFetchComplete?.(fetchRequest.arrivalPose ?? 'celebrating', fetchRequest.arrivalTip);
        isBusyFetchingRef.current = false;
        return;
      }

      // Phase A: Trot toward the clicked icon using dog-run
      setRoamPoseOverride('curious');
      setGhostLabel(null);
      const runDist = Math.hypot(startPt.x - posRef.current.x, startPt.y - posRef.current.y);
      const runMs = Math.min(460, Math.max(210, Math.round(runDist * 0.52)));
      await animateAlongPath(
        [posRef.current, startPt],
        runMs,
        'walking',
        Math.max(2, Math.round(runDist / 120)),
      );

      if (activeFetchIdRef.current !== taskId) return;

      // Phase B: Grab ghost pill & drag along curved arc to destination using dog-run
      setRoamPoseOverride('pulling');
      setGhostLabel(fetchRequest.label);
      const dragWaypoints = computeCurvedDragWaypoints(startPt, destPt, 18, 52);
      const dragDist = Math.hypot(destPt.x - startPt.x, destPt.y - startPt.y);
      const dragMs = Math.min(640, Math.max(340, Math.round(dragDist * 0.82)));
      await animateAlongPath(
        dragWaypoints,
        dragMs,
        'pulling',
        Math.max(2, Math.round(dragDist / 110)),
      );

      if (activeFetchIdRef.current !== taskId) return;

      // Phase C: Drop ghost pill, trigger pulse, jump joyfully with dog-excited
      setGhostLabel(null);
      setArrivalHalo({ x: destPt.x + 56, y: destPt.y + 52 });
      setTimeout(() => setArrivalHalo(null), 700);

      if (destEl) {
        destEl.classList.remove('mascot-drop-pulse');
        void destEl.offsetWidth;
        destEl.classList.add('mascot-drop-pulse');
      }

      fetchRequest.onArrive?.();
      const celebratePose = fetchRequest.arrivalPose ?? 'celebrating';
      setRoamPoseOverride('celebrating');
      onFetchComplete?.(celebratePose, fetchRequest.arrivalTip);

      // Expressive double-bounce celebration
      await animateAlongPath([destPt, destPt], 460, 'celebrating', 2);
      if (activeFetchIdRef.current !== taskId) return;

      // Hold tip briefly (~1.1s) before settling calmly
      await new Promise((r) => setTimeout(r, 1050));
      if (activeFetchIdRef.current !== taskId) return;

      // Phase D: Step smoothly back to a calm peripheral margin if over the navbar or central reading area
      const isOverTop = posRef.current.y < 120;
      const isOverCenter =
        posRef.current.y < vh - 165 &&
        posRef.current.x > 140 &&
        posRef.current.x < vw - 170;
      if (isOverTop || isOverCenter) {
        const safeSpot = clampMascotPosition(
          vw - 134,
          vh - 136,
          vw,
          vh,
          114,
          114,
        );
        setRoamPoseOverride('curious');
        await animateAlongPath([posRef.current, safeSpot], 760, 'walking', 3);
      }

      if (activeFetchIdRef.current !== taskId) return;
      setRoamPoseOverride(null);
      setActiveRoamMode('idle');
      setMotionStyle(computeMascotMotionStyle(0, 'idle', 0, facingRef.current));
      isBusyFetchingRef.current = false;
    };

    runFetchSequence();

    return () => {
      cancelAnimation();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchRequest, paused]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cancelAnimation();
      if (petTimerRef.current) clearTimeout(petTimerRef.current);
    };
  }, []);

  const effectivePose: MascotPose =
    paused || isIdleSleeping ? 'resting' : (roamPoseOverride ?? pose);
  const spriteKey = mapPoseToSprite(effectivePose, activeRoamMode, pettingExcited);
  const sprite = PUPPY_SPRITES[spriteKey];

  const isNearTop = position.y < 175;
  const isNearLeft = position.x < 230;
  // Flip horizontally ONLY for running/side-facing motion when facing left
  const flipX = spriteKey === 'run' && motionStyle.facing === 'left' ? -1 : 1;

  const handlePuppyClick = () => {
    if (paused || isIdleSleeping) {
      setIsIdleSleeping(false);
      setActiveRoamMode('idle');
      if (paused) onTogglePause();
      onWakeFromIdle?.();
      return;
    }
    // Play a joyful excited jump when clicked directly!
    setPettingExcited(true);
    onPetPuppy?.();
    if (petTimerRef.current) clearTimeout(petTimerRef.current);
    petTimerRef.current = setTimeout(() => {
      setPettingExcited(false);
    }, 1150);
  };

  return (
    <div
      className="fixed inset-0 z-[60] pointer-events-none overflow-hidden"
      aria-live="polite"
      data-testid="mascot-companion"
      data-pose={effectivePose}
      data-sprite={spriteKey}
      data-paused={paused ? 'true' : 'false'}
      data-dragging={ghostLabel ? 'true' : 'false'}
    >
      {/* Subtle arrival pulse halo when dropping a fetched icon/tab */}
      <AnimatePresence>
        {arrivalHalo && (
          <motion.div
            initial={{ opacity: 0.7, scale: 0.6 }}
            animate={{ opacity: 0, scale: 1.85 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="fixed top-0 left-0 w-10 h-10 -ml-5 -mt-5 rounded-full border-2 border-[#2C4A2E]/60 bg-[#E3EADD]/35 pointer-events-none"
            style={{
              transform: `translate3d(${arrivalHalo.x}px, ${arrivalHalo.y}px, 0)`,
            }}
          />
        )}
      </AnimatePresence>

      {/* Free-roaming GPU-positioned 3D puppy stage */}
      <div
        className="fixed top-0 left-0 pointer-events-none will-change-transform"
        style={{
          transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
          perspective: '900px',
        }}
      >
        {/* Contextual 1-line speech bubble anchored cleanly above or below puppy */}
        <AnimatePresence mode="wait">
          {!paused && !isIdleSleeping && !ghostLabel && tip && (
            <motion.div
              key={tip}
              initial={{ opacity: 0, y: isNearTop ? -6 : 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: isNearTop ? -4 : 4, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className={`pointer-events-auto absolute z-20 bg-[#FFFFFF] border border-[#D5CFC2] shadow-[0_3px_12px_rgba(28,42,57,0.08)] rounded-xl px-3.5 py-2 text-xs leading-relaxed text-[#1C2A39] w-[252px] ${
                isNearTop ? 'top-[120px]' : 'bottom-[118px]'
              } ${isNearLeft ? 'left-0' : 'right-0'}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold text-[#2C4A2E] mb-0.5">
                    {POSE_FRIENDLY_NAME[effectivePose]}
                  </p>
                  <p className="text-[#1C2A39]">{tip}</p>
                </div>
                <button
                  type="button"
                  onClick={onDismissTip}
                  aria-label="Dismiss companion tip"
                  className="text-[#52606D] hover:text-[#1C2A39] p-0.5 rounded transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating ghost clone of the dragged icon/tab tethered beside puppy's paws */}
        <AnimatePresence>
          {ghostLabel && (
            <motion.div
              data-testid="mascot-ghost-clone"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 0.96, scale: 1 }}
              exit={{ opacity: 0, scale: 0.7 }}
              transition={{ duration: 0.16 }}
              className={`pointer-events-none absolute top-6 z-30 inline-flex items-center gap-1.5 rounded-lg border border-[#1C2A39] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#1C2A39] shadow-[0_4px_12px_rgba(28,42,57,0.14)] whitespace-nowrap ${
                motionStyle.facing === 'left' ? '-left-[124px]' : '-right-[124px]'
              }`}
            >
              <Sparkles className="w-3 h-3 text-[#2C4A2E] shrink-0" />
              <span className="max-w-[150px] truncate">{ghostLabel}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 3D-feeling interactive puppy stage (ONLY clickable area) */}
        <div
          className="relative flex flex-col items-center justify-end"
          style={{
            width: 114,
            height: 114,
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Exact Soft Elliptical Ground Shadow directly beneath paws */}
          <div
            aria-hidden="true"
            data-testid="mascot-ground-shadow"
            className="absolute bottom-1 w-[82px] h-[18px] rounded-full pointer-events-none will-change-transform"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(28, 42, 57, 0.22) 0%, rgba(28, 42, 57, 0) 72%)',
              opacity: motionStyle.shadowOpacity,
              transform: `translate3d(${motionStyle.shadowOffsetX}px, 0, 0) scale(${motionStyle.shadowScaleX}, ${motionStyle.shadowScaleY})`,
              transition: 'transform 120ms ease-out, opacity 120ms ease-out',
            }}
          />

          <button
            type="button"
            data-testid="mascot-puppy-btn"
            onClick={handlePuppyClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            aria-label={
              paused || isIdleSleeping
                ? 'Wake Atlas puppy companion'
                : `${sprite.alt} — click to greet`
            }
            title={
              paused || isIdleSleeping
                ? 'Click to wake Atlas Pup'
                : 'Click Atlas Pup to say hello (use Pause Dog in navbar to rest)'
            }
            className="pointer-events-auto relative flex items-end justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C2A39] rounded-2xl bg-transparent border-0 p-0"
            style={{
              transformStyle: 'preserve-3d',
              transform: `translate3d(0, ${motionStyle.hopY + (isHovered && !paused ? -4 : 0)}px, 0) rotateY(${motionStyle.rotateY}deg) rotateZ(${motionStyle.rotateZ}deg) scale(${flipX * motionStyle.scaleX}, ${motionStyle.scaleY})`,
              transition: 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={spriteKey}
                initial={{ opacity: 0.75, scale: 0.94 }}
                animate={
                  spriteKey === 'excited'
                    ? {
                        opacity: 1,
                        y: [0, -10, 0, -6, 0],
                        scaleX: [1, 0.94, 1.04, 0.95, 1],
                        scaleY: [1, 1.08, 0.95, 1.06, 1],
                        transition: {
                          opacity: { duration: 0.14 },
                          duration: 0.85,
                          ease: 'easeInOut',
                        },
                      }
                    : spriteKey === 'sit' && !paused && !isIdleSleeping
                      ? {
                          opacity: 1,
                          scaleY: [1, 1.03, 1],
                          rotateZ: [0, -2.5, 0, 2.5, 0],
                          transition: {
                            opacity: { duration: 0.16 },
                            scaleY: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' },
                            rotateZ: { duration: 7.2, repeat: Infinity, ease: 'easeInOut' },
                          },
                        }
                      : {
                          opacity: 1,
                          y: 0,
                          scale: 1,
                          transition: { duration: 0.14 },
                        }
                }
                exit={{ opacity: 0.75, scale: 0.95, transition: { duration: 0.1 } }}
                className="flex items-end justify-center origin-bottom"
                style={{
                  width: paused || isIdleSleeping ? 88 : sprite.width,
                  height: paused || isIdleSleeping ? 88 : sprite.height,
                }}
              >
                <img
                  src={sprite.src}
                  alt={sprite.alt}
                  draggable={false}
                  className="w-full h-full object-contain mix-blend-multiply select-none opacity-100 pointer-events-none"
                />
              </motion.div>
            </AnimatePresence>
          </button>
        </div>
      </div>
    </div>
  );
};
