"use client";

/**
 * apps/web/app/kyc/components/LivenessChallenge.tsx
 *
 * Runs the liveness challenge sequence with REAL in-browser detection (MediaPipe
 * FaceLandmarker). For each issued challenge it watches the live video, confirms
 * the user actually performed the action (blink / head turn / hold still), and
 * captures the confirming frame at that moment. All captured frames are then sent
 * to the sidecar /verify.
 *
 * The client is a GUIDE + capturer only — it decides when to snap a good frame.
 * It is NOT the gate: the sidecar's evaluate_liveness re-checks every submitted
 * frame server-side, so a tampered client cannot assert a pass. The detection
 * metrics/thresholds here mirror the server (see lib/livenessDetect.ts) so a
 * frame the client accepts also satisfies the server's check.
 *
 * Replaces the previous blind fixed-interval capture, which snapped frames on a
 * timer regardless of whether the action was performed — the root cause of
 * LIVENESS_CHALLENGE_FAILED once the server's real heuristics came online.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { useCamera } from "../hooks/useCamera";
import { Alert, FaceWindow } from "../../../components/flow/Flow";
import { getFaceLandmarker } from "../lib/faceLandmarker";
import { challengeMet, computeMetrics, EAR_BLINK, PITCH_DEG, YAW_DEG, type Pt } from "../lib/livenessDetect";
import {
  blobToBase64,
  getChallenges,
  instructionFor,
  sidecarConfigured,
  submitFrames,
  type ChallengeList,
} from "../lib/biometric";

interface Props {
  sessionId: string;
  captureCredential: string;
  onComplete: (passed: boolean) => void;
  onError: (message: string) => void;
}

type Phase = "loading" | "running" | "submitting" | "error";

const HOLD_MS = 350; // how long a sustained pose (turn / hold-still) must be held
const STILL_EPSILON = 0.004; // max per-frame nose movement counted as "still"

function metHint(challenge: string | undefined, met: boolean, faceVisible: boolean): string {
  if (!faceVisible) return "Put your face in the window";
  if (met) return "Hold it there";
  return challenge ? instructionFor(challenge) : "Get ready";
}

export default function LivenessChallenge({ sessionId, captureCredential, onComplete, onError }: Props) {
  const { videoRef, error: camError, isReady, startCamera, stopCamera, captureFrame } = useCamera();
  const [phase, setPhase] = useState<Phase>("loading");
  const [challenges, setChallenges] = useState<ChallengeList | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [faceVisible, setFaceVisible] = useState(true);
  const [met, setMet] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);

  const runStartedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const collectedRef = useRef<string[]>([]);
  const indexRef = useRef(0);
  const heldSinceRef = useRef<number | null>(null);
  const prevNoseRef = useRef<Pt | null>(null);
  const capturingRef = useRef(false);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const lastTsRef = useRef(0);

  // 1. Load challenges + the face model + open the camera. Guarded per attempt.
  const begin = useCallback(async () => {
    setLocalError(null);
    setPhase("loading");
    setCurrentIndex(0);
    setMet(false);
    setHoldProgress(0);
    runStartedRef.current = false;
    collectedRef.current = [];
    indexRef.current = 0;
    heldSinceRef.current = null;
    prevNoseRef.current = null;
    capturingRef.current = false;

    if (!sidecarConfigured()) {
      onError("Biometric service not configured");
      return;
    }
    try {
      const list = await getChallenges(sessionId, captureCredential);
      if (list.challenges.length === 0) {
        onError("No verification challenges were issued. Please try again.");
        return;
      }
      setChallenges(list);
      landmarkerRef.current = await getFaceLandmarker(); // may take a moment on first load
      await startCamera();
      setPhase("running");
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Could not start verification.");
      setPhase("error");
    }
  }, [sessionId, captureCredential, onError, startCamera]);

  useEffect(() => {
    void begin();
    // begin is stable (useCallback); intentionally run once on mount/attempt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Detection loop: confirm each challenge, capture its frame, advance.
  useEffect(() => {
    if (phase !== "running" || !isReady || !challenges || runStartedRef.current) return;
    const landmarker = landmarkerRef.current;
    const video = videoRef.current;
    if (!landmarker || !video) return;
    runStartedRef.current = true;

    let cancelled = false;
    // Throttle for the permanent per-frame head-pose log (see below). Logging on
    // every animation frame (~60fps) would flood; ~250ms keeps it readable and is
    // enough to diagnose a stuck gesture after the fact.
    let lastLogAt = 0;

    const finishAll = async () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopCamera();
      setPhase("submitting");
      try {
        await submitFrames(sessionId, challenges.challenge_sequence_id, collectedRef.current, captureCredential);
        onComplete(true);
      } catch (err) {
        setLocalError(err instanceof Error ? err.message : "Could not submit your verification.");
        setPhase("error");
      }
    };

    const confirmAndAdvance = async () => {
      if (capturingRef.current) return;
      capturingRef.current = true;
      const blob = await captureFrame();
      if (blob) {
        try {
          collectedRef.current.push(await blobToBase64(blob));
        } catch {
          /* skip a frame that failed to encode rather than abort the whole run */
        }
      }
      heldSinceRef.current = null;
      prevNoseRef.current = null;
      setHoldProgress(0);
      setMet(false);
      const next = indexRef.current + 1;
      if (next >= challenges.challenges.length) {
        await finishAll();
        return;
      }
      indexRef.current = next;
      setCurrentIndex(next);
      capturingRef.current = false;
    };

    const tick = () => {
      if (cancelled) return;
      const now = performance.now();
      // detectForVideo requires a strictly increasing timestamp.
      const ts = now > lastTsRef.current ? now : lastTsRef.current + 1;
      lastTsRef.current = ts;

      let landmarks: Pt[] | undefined;
      let poseMatrix: Float32Array | number[] | undefined;
      try {
        const result = landmarker.detectForVideo(video, ts);
        landmarks = result?.faceLandmarks?.[0] as Pt[] | undefined;
        poseMatrix = result?.facialTransformationMatrixes?.[0]?.data;
      } catch {
        landmarks = undefined;
        poseMatrix = undefined;
      }

      if (!landmarks) {
        setFaceVisible(false);
        setMet(false);
        heldSinceRef.current = null;
        setHoldProgress(0);
      } else if (!capturingRef.current) {
        setFaceVisible(true);
        const challenge = challenges.challenges[indexRef.current];
        if (challenge) {
          const m = computeMetrics(landmarks, poseMatrix);

          let satisfied: boolean;
          if (challenge === "HOLD_STILL") {
            const prev = prevNoseRef.current;
            satisfied = prev ? Math.hypot(m.nose.x - prev.x, m.nose.y - prev.y) < STILL_EPSILON : false;
            prevNoseRef.current = m.nose;
          } else {
            satisfied = challengeMet(challenge, m);
          }
          setMet(satisfied);

          // Permanent diagnostic (not a one-off build): throttled per-frame
          // head-pose log so a gesture that stops completing leaves its numbers
          // behind. No PII — only angles/thresholds, rounded. Mirrors the
          // backend's liveness.frame_check line.
          if (now - lastLogAt > 250) {
            lastLogAt = now;
            // eslint-disable-next-line no-console
            console.info("[liveness.frame]", {
              challenge,
              pitchDeg: Number.isFinite(m.pitchDeg) ? Math.round(m.pitchDeg * 10) / 10 : null,
              yawDeg: Number.isFinite(m.yawDeg) ? Math.round(m.yawDeg * 10) / 10 : null,
              ear: Math.round(m.ear * 1000) / 1000,
              pitchThreshDeg: PITCH_DEG,
              yawThreshDeg: YAW_DEG,
              earThresh: EAR_BLINK,
              met: satisfied,
            });
          }

          if (challenge === "BLINK") {
            // A blink is transient — confirm on the first frame that meets it.
            if (satisfied) void confirmAndAdvance();
          } else if (satisfied) {
            if (heldSinceRef.current == null) heldSinceRef.current = now;
            const held = now - heldSinceRef.current;
            setHoldProgress(Math.min(1, held / HOLD_MS));
            if (held >= HOLD_MS) void confirmAndAdvance();
          } else {
            heldSinceRef.current = null;
            setHoldProgress(0);
          }
        }
      }

      if (!cancelled) rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [phase, isReady, challenges, videoRef, captureFrame, stopCamera, sessionId, captureCredential, onComplete]);

  const total = challenges?.challenges.length ?? 0;
  const currentType = challenges?.challenges[currentIndex];

  if (phase === "error" || camError) {
    return (
      <>
        <h1 className="askline">We can’t see you yet</h1>
        <Alert>{camError || localError}</Alert>
        <button type="button" className="btn" onClick={() => void begin()}>
          Try again
        </button>
      </>
    );
  }

  const running = phase === "running" && total > 0;

  return (
    <>
      <h1 className="askline" aria-live="assertive">
        {running ? metHint(currentType, met, faceVisible) : phase === "submitting" ? "Got it" : "Opening your camera"}
      </h1>
      <FaceWindow
        parts={total || 1}
        done={phase === "submitting" ? total : currentIndex}
        hold={holdProgress}
        met={running && met}
        lost={running && !faceVisible}
        ask={running ? currentType : undefined}
        cover={phase === "submitting" ? "Sending…" : phase === "loading" ? "One moment" : undefined}
      >
        <video ref={videoRef} muted playsInline autoPlay />
      </FaceWindow>
      <p className="count">
        {running ? `${Math.min(currentIndex + 1, total)} of ${total}. ` : ""}Face the light and take off hats or dark glasses.
      </p>
    </>
  );
}
