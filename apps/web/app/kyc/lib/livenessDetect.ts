/**
 * apps/web/app/kyc/lib/livenessDetect.ts
 *
 * Client-side liveness metrics, kept DELIBERATELY in lockstep with the server's
 * apps/biometric/services/liveness_service.py + services/head_pose.py (same
 * landmark indices, same sign convention, same thresholds in degrees). The client
 * uses these only to decide WHEN the user has performed a challenge and a frame is
 * worth capturing. Because the convention matches, a frame the client accepts also
 * satisfies the server's authoritative re-check on /verify. Keep in sync.
 *
 * HEAD POSE: TURN_UP/DOWN/LEFT/RIGHT now use a real head-pose pitch/yaw in DEGREES,
 * read from MediaPipe FaceLandmarker's facialTransformationMatrix. This replaced a
 * frame-absolute `nose.y - 0.5` pitch that was unreachable from a normal below-eye
 * phone angle, so "tilt up" (step of 4) could never complete. The server recovers
 * the same pose from 2D landmarks via cv2.solvePnP.
 *
 * Sign convention (must match head_pose.py):
 *   pitch > 0 = UP,  pitch < 0 = DOWN,  yaw > 0 = subject-RIGHT,  yaw < 0 = LEFT.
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

// Thresholds — must match config.py (LIVENESS_EAR_BLINK / LIVENESS_YAW_DEG /
// LIVENESS_PITCH_DEG). YAW_DEG / PITCH_DEG are real head-pose angles in DEGREES.
export const EAR_BLINK = 0.21;
export const YAW_DEG = 15;
export const PITCH_DEG = 15;

// MediaPipe does not document the sign/handedness of its transformation matrix,
// so these isolate the one bit that can only be confirmed on a real handset. If
// an on-device run shows "look up" logging a NEGATIVE pitch (or left/right
// swapped), flip the offending constant to -1 — no other change needed. The
// per-frame log in LivenessChallenge prints the live values to make this obvious.
const MP_PITCH_SIGN = 1;
const MP_YAW_SIGN = 1;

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

/**
 * Real head pose (degrees) from the FaceLandmarker 4x4 facialTransformationMatrix.
 * The matrix is column-major, mapping the canonical face model (X right, Y up,
 * Z out of the face toward the camera) into camera space; its third column is the
 * face "forward" vector. Returns NaN angles when the matrix is missing/degenerate,
 * which makes every directional challenge fail closed.
 */
export function headPoseFromMatrix(data: Float32Array | number[] | undefined | null): { pitchDeg: number; yawDeg: number } {
  if (!data || data.length < 11) return { pitchDeg: NaN, yawDeg: NaN };
  // Column-major: element (row r, col c) = data[c*4 + r]. Forward = 3rd column.
  const fx = data[8]!;
  const fy = data[9]!;
  const fz = data[10]!;
  if (![fx, fy, fz].every((v) => Number.isFinite(v))) return { pitchDeg: NaN, yawDeg: NaN };
  const RAD = 180 / Math.PI;
  const pitchDeg = MP_PITCH_SIGN * Math.atan2(fy, Math.hypot(fx, fz)) * RAD; // + up
  const yawDeg = MP_YAW_SIGN * Math.atan2(-fx, fz) * RAD;                    // + subject-right
  return { pitchDeg, yawDeg };
}

export interface Metrics {
  ear: number;
  pitchDeg: number; // + up,            NaN if no pose
  yawDeg: number; // + subject-right,   NaN if no pose
  nose: Pt;
}

export function computeMetrics(lms: Pt[], matrix?: Float32Array | number[] | null): Metrics {
  const { pitchDeg, yawDeg } = headPoseFromMatrix(matrix);
  return {
    ear: Math.min(eyeAspectRatio(lms, LEFT_EYE), eyeAspectRatio(lms, RIGHT_EYE)),
    pitchDeg,
    yawDeg,
    nose: lms[NOSE_TIP]!,
  };
}

/**
 * Whether a single frame satisfies the given challenge. HOLD_STILL is handled by
 * the caller (frame-to-frame stillness over time), not here. Mirrors the server's
 * `_satisfied_for_frame`.
 */
export function challengeMet(challenge: string, m: Metrics): boolean {
  if (challenge === "BLINK") return m.ear < EAR_BLINK;
  if (challenge === "HOLD_STILL") return true; // confirmed via sustained stillness in the capture loop
  // Every directional / centring check needs a real pose. A NaN pose (no matrix)
  // proves nothing and must fail closed.
  if (!Number.isFinite(m.pitchDeg) || !Number.isFinite(m.yawDeg)) return false;
  switch (challenge) {
    case "TURN_LEFT":
      return m.yawDeg < -YAW_DEG;
    case "TURN_RIGHT":
      return m.yawDeg > YAW_DEG;
    case "TURN_UP":
      return m.pitchDeg > PITCH_DEG;
    case "TURN_DOWN":
      return m.pitchDeg < -PITCH_DEG;
    case "RETURN_CENTER":
      return Math.abs(m.yawDeg) < YAW_DEG && Math.abs(m.pitchDeg) < PITCH_DEG;
    default:
      return true; // unknown challenge → don't block
  }
}
