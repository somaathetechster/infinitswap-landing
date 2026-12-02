/**
 * apps/web/app/kyc/lib/livenessDetect.ts
 *
 * Client-side liveness metrics, kept DELIBERATELY identical to the server's
 * apps/biometric/services/liveness_service.py (same landmark indices, same
 * formulas, same thresholds). The client uses these only to decide WHEN the user
 * has performed a challenge and a frame is worth capturing. Because the formulas
 * match, a frame the client accepts will also satisfy the server's authoritative
 * re-check on /verify. Keep these in sync with the Python if either side changes.
 */

export interface Pt {
  x: number;
  y: number;
  z?: number;
}

// MediaPipe FaceMesh/FaceLandmarker canonical 6-point eye sets + nose tip.
// `as const` so the fixed indices aren't widened to `number | undefined`.
const LEFT_EYE = [33, 160, 158, 133, 153, 144] as const;
const RIGHT_EYE = [362, 385, 387, 263, 373, 380] as const;
const NOSE_TIP = 1;

// Thresholds — must match liveness_service.py (_EAR_BLINK/_YAW_TURN/_PITCH_TURN).
export const EAR_BLINK = 0.21;
export const YAW_TURN = 0.12;
export const PITCH_TURN = 0.10;

function dist(a: Pt, b: Pt): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// `lms[i]!` is safe here: a detected face always has the full 478-point mesh, and
// every index used is well below that. Kept explicit to satisfy strict indexing.
function eyeAspectRatio(lms: Pt[], idx: readonly [number, number, number, number, number, number]): number {
  const p0 = lms[idx[0]]!;
  const p1 = lms[idx[1]]!;
  const p2 = lms[idx[2]]!;
  const p3 = lms[idx[3]]!;
  const p4 = lms[idx[4]]!;
  const p5 = lms[idx[5]]!;
  const h = dist(p0, p3);
  return h > 0 ? (dist(p1, p5) + dist(p2, p4)) / (2 * h) : 1;
}

export interface Metrics {
  ear: number;
  yaw: number; // eye-midpoint.x - nose.x  (mirrored for the scaleX(-1) preview; +right = user's right)
  pitch: number; // nose.y - 0.5  (+down / -up)
  nose: Pt;
}

export function computeMetrics(lms: Pt[]): Metrics {
  const eyeMidX = (lms[LEFT_EYE[0]]!.x + lms[RIGHT_EYE[3]]!.x) / 2;
  const nose = lms[NOSE_TIP]!;
  return {
    ear: Math.min(eyeAspectRatio(lms, LEFT_EYE), eyeAspectRatio(lms, RIGHT_EYE)),
    yaw: eyeMidX - nose.x, // mirrored to match the scaleX(-1) preview; MUST match liveness_service.py
    pitch: nose.y - 0.5,
    nose,
  };
}

/**
 * Whether a single frame satisfies the given challenge. HOLD_STILL is handled by
 * the caller (frame-to-frame stillness over time), not here. Mirrors the server's
 * `_satisfied`.
 */
export function challengeMet(challenge: string, m: Metrics): boolean {
  switch (challenge) {
    case "BLINK":
      return m.ear < EAR_BLINK;
    case "TURN_LEFT":
      return m.yaw < -YAW_TURN;
    case "TURN_RIGHT":
      return m.yaw > YAW_TURN;
    case "TURN_UP":
      return m.pitch < -PITCH_TURN;
    case "TURN_DOWN":
      return m.pitch > PITCH_TURN;
    case "RETURN_CENTER":
      return Math.abs(m.yaw) < YAW_TURN;
    case "HOLD_STILL":
      return true; // confirmed via sustained stillness in the capture loop
    default:
      return true; // unknown challenge → don't block
  }
}
