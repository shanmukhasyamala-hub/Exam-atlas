export interface Point2D {
  x: number;
  y: number;
}

export interface MascotMotionStyle {
  facing: 'left' | 'right';
  rotateY: number;
  rotateZ: number;
  hopY: number;
  scaleX: number;
  scaleY: number;
  shadowScaleX: number;
  shadowScaleY: number;
  shadowOffsetX: number;
  shadowOpacity: number;
}

/**
 * Clamps mascot top-left coordinates so the puppy always remains comfortably
 * inside the current viewport with safe margins.
 */
export function clampMascotPosition(
  x: number,
  y: number,
  viewportW: number,
  viewportH: number,
  mascotW = 92,
  mascotH = 98,
  padding = 16,
): Point2D {
  const minX = padding;
  const minY = Math.max(padding, 72); // keep clear of top navbar header height when idling
  const maxX = Math.max(minX, viewportW - mascotW - padding);
  const maxY = Math.max(minY, viewportH - mascotH - padding);

  return {
    x: Math.round(Math.min(maxX, Math.max(minX, x))),
    y: Math.round(Math.min(maxY, Math.max(minY, y))),
  };
}

/**
 * Clamps target coordinates during active fetch/drag (allows reaching navbar tabs at top).
 */
export function clampFetchPosition(
  x: number,
  y: number,
  viewportW: number,
  viewportH: number,
  mascotW = 92,
  mascotH = 98,
  padding = 10,
): Point2D {
  const minX = padding;
  const minY = padding;
  const maxX = Math.max(minX, viewportW - mascotW - padding);
  const maxY = Math.max(minY, viewportH - mascotH - padding);

  return {
    x: Math.round(Math.min(maxX, Math.max(minX, x))),
    y: Math.round(Math.min(maxY, Math.max(minY, y))),
  };
}

/**
 * Picks a calm, safe peripheral resting spot around the viewport edges/corners
 * so the puppy roams naturally without sitting on central reading text.
 */
export function pickSafeWanderSpot(
  current: Point2D,
  viewportW: number,
  viewportH: number,
  seed = Math.random(),
): Point2D {
  const pad = 22;
  const mascotW = 92;
  const mascotH = 98;
  const rightX = Math.max(pad, viewportW - mascotW - pad);
  const bottomY = Math.max(92, viewportH - mascotH - pad);

  const candidates: Point2D[] = [
    { x: rightX, y: bottomY }, // bottom-right classic spot
    { x: rightX - Math.min(180, viewportW * 0.14), y: bottomY }, // lower-right margin
    { x: pad + 12, y: bottomY }, // bottom-left
    { x: Math.round(viewportW * 0.5 - mascotW / 2), y: bottomY }, // bottom-center edge
    { x: rightX, y: Math.max(120, Math.round(viewportH * 0.58)) }, // mid-right margin
    { x: pad + 8, y: Math.max(130, Math.round(viewportH * 0.68)) }, // lower-left edge
  ];

  // Filter out points too close to the current position
  const distant = candidates.filter(
    (pt) => Math.hypot(pt.x - current.x, pt.y - current.y) > 90,
  );
  const pool = distant.length > 0 ? distant : candidates;
  const index = Math.floor(Math.abs(seed) * pool.length) % pool.length;
  const chosen = pool[index];

  return clampMascotPosition(chosen.x, chosen.y, viewportW, viewportH, mascotW, mascotH, pad);
}

/**
 * Computes 3D CSS perspective transforms & dynamic ground shadow physics
 * based on horizontal delta, motion state, and hop cycle phase (0..1).
 */
export function computeMascotMotionStyle(
  dx: number,
  mode: 'idle' | 'walking' | 'pulling' | 'celebrating' | 'resting',
  hopPhase = 0,
  lastFacing: 'left' | 'right' = 'right',
): MascotMotionStyle {
  const facing: 'left' | 'right' =
    Math.abs(dx) > 4 ? (dx < 0 ? 'left' : 'right') : lastFacing;

  const dirSign = facing === 'left' ? -1 : 1;

  if (mode === 'resting') {
    return {
      facing,
      rotateY: 0,
      rotateZ: 0,
      hopY: 2,
      scaleX: 1,
      scaleY: 0.98,
      shadowScaleX: 1.06,
      shadowScaleY: 0.92,
      shadowOffsetX: 0,
      shadowOpacity: 0.85,
    };
  }

  if (mode === 'celebrating') {
    const bounce = Math.abs(Math.sin(hopPhase * Math.PI * 2));
    return {
      facing,
      rotateY: dirSign * 6,
      rotateZ: dirSign * (bounce * 4 - 2),
      hopY: -Math.round(bounce * 15),
      scaleX: Number((1 - bounce * 0.06).toFixed(3)),
      scaleY: Number((1 + bounce * 0.08).toFixed(3)),
      shadowScaleX: Number((0.92 - bounce * 0.24).toFixed(3)),
      shadowScaleY: Number((0.9 - bounce * 0.2).toFixed(3)),
      shadowOffsetX: 0,
      shadowOpacity: Number((0.85 - bounce * 0.35).toFixed(3)),
    };
  }

  if (mode === 'pulling') {
    const stride = Math.sin(hopPhase * Math.PI * 2);
    const lift = Math.max(0, stride);
    return {
      facing,
      rotateY: dirSign * 10,
      rotateZ: dirSign * -4,
      hopY: -Math.round(lift * 7),
      scaleX: Number((1.03 - lift * 0.03).toFixed(3)),
      scaleY: Number((0.98 + lift * 0.04).toFixed(3)),
      shadowScaleX: Number((1.16 - lift * 0.14).toFixed(3)),
      shadowScaleY: Number((0.92 - lift * 0.08).toFixed(3)),
      shadowOffsetX: dirSign * -7,
      shadowOpacity: Number((0.9 - lift * 0.22).toFixed(3)),
    };
  }

  if (mode === 'walking') {
    const bounce = Math.abs(Math.sin(hopPhase * Math.PI * 2));
    return {
      facing,
      rotateY: dirSign * 8,
      rotateZ: dirSign * 4,
      hopY: -Math.round(bounce * 9),
      scaleX: Number((1.02 - bounce * 0.04).toFixed(3)),
      scaleY: Number((0.99 + bounce * 0.05).toFixed(3)),
      shadowScaleX: Number((1.12 - bounce * 0.18).toFixed(3)),
      shadowScaleY: Number((0.94 - bounce * 0.14).toFixed(3)),
      shadowOffsetX: dirSign * -6,
      shadowOpacity: Number((0.88 - bounce * 0.26).toFixed(3)),
    };
  }

  // Idle sitting snugly over shadow
  return {
    facing,
    rotateY: 0,
    rotateZ: 0,
    hopY: 0,
    scaleX: 1,
    scaleY: 1,
    shadowScaleX: 0.96,
    shadowScaleY: 0.96,
    shadowOffsetX: 0,
    shadowOpacity: 0.92,
  };
}

/**
 * Generates quadratic Bezier curve points from start to destination
 * so the puppy drags clicked icons along an expressive arc rather than a rigid straight line.
 */
export function computeCurvedDragWaypoints(
  start: Point2D,
  end: Point2D,
  steps = 20,
  arcLift = 56,
): Point2D[] {
  const safeSteps = Math.max(2, steps);
  const midX = (start.x + end.x) / 2;
  const dist = Math.hypot(end.x - start.x, end.y - start.y);
  const adaptiveLift = Math.min(arcLift, Math.max(22, dist * 0.18));
  // Arc gently upward if moving lower on screen, or gently downward if already near top edge
  const controlY =
    Math.min(start.y, end.y) < 95
      ? Math.max(start.y, end.y) + adaptiveLift
      : Math.min(start.y, end.y) - adaptiveLift;

  const points: Point2D[] = [];
  for (let i = 0; i <= safeSteps; i++) {
    const t = i / safeSteps;
    const inv = 1 - t;
    const x = inv * inv * start.x + 2 * inv * t * midX + t * t * end.x;
    const y = inv * inv * start.y + 2 * inv * t * controlY + t * t * end.y;
    points.push({ x: Math.round(x), y: Math.round(y) });
  }
  return points;
}
