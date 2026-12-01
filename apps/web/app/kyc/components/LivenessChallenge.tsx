"use client";

/**
 * apps/web/app/kyc/components/LivenessChallenge.tsx
 *
 * Runs the liveness challenge sequence: fetches challenges from the sidecar,
 * opens the camera, auto-advances through each challenge capturing one JPEG
 * frame per challenge (no in-browser CV — a simple timer), then submits all
 * frames (base64 JSON) to the sidecar /verify. "Frames accepted" (2xx) means
 * this step is done; the PASSED/FAILED decision comes from result polling in the
 * parent (BiometricStep).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useCamera } from "../hooks/useCamera";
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
  onComplete: (passed: boolean) => void;
  onError: (message: string) => void;
}

type Phase = "loading" | "running" | "submitting" | "error";

const FRAME_INTERVAL_MS = 1500;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function LivenessChallenge({ sessionId, onComplete, onError }: Props) {
  const { videoRef, error: camError, isReady, startCamera, stopCamera, captureFrame } = useCamera();
  const [phase, setPhase] = useState<Phase>("loading");
  const [challenges, setChallenges] = useState<ChallengeList | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);
  const runStartedRef = useRef(false);

  // 1. Load challenges + open camera. Guarded so it runs once per "attempt".
  const begin = useCallback(async () => {
    setLocalError(null);
    setPhase("loading");
    setCurrentIndex(0);
    runStartedRef.current = false;

    if (!sidecarConfigured()) {
      onError("Biometric service not configured");
      return;
    }
    try {
      const list = await getChallenges(sessionId);
      if (list.challenges.length === 0) {
        onError("No verification challenges were issued. Please try again.");
        return;
      }
      setChallenges(list);
      await startCamera();
      setPhase("running");
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Could not start verification.");
      setPhase("error");
    }
  }, [sessionId, onError, startCamera]);

  useEffect(() => {
    void begin();
    // begin is stable (useCallback); intentionally run once on mount/attempt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Once the camera is ready, run the capture sequence exactly once.
  useEffect(() => {
    if (phase !== "running" || !isReady || !challenges || runStartedRef.current) return;
    runStartedRef.current = true;

    let cancelled = false;
    (async () => {
      const collected: string[] = [];
      for (let i = 0; i < challenges.challenges.length; i += 1) {
        if (cancelled) return;
        setCurrentIndex(i);
        await delay(FRAME_INTERVAL_MS);
        if (cancelled) return;
        const blob = await captureFrame();
        if (blob) {
          try {
            collected.push(await blobToBase64(blob));
          } catch {
            /* skip a frame that failed to encode rather than abort the whole run */
          }
        }
      }
      if (cancelled) return;
      stopCamera();
      setPhase("submitting");
      try {
        await submitFrames(sessionId, challenges.challenge_sequence_id, collected);
        onComplete(true);
      } catch (err) {
        setLocalError(err instanceof Error ? err.message : "Could not submit your verification.");
        setPhase("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [phase, isReady, challenges, captureFrame, stopCamera, submitFrames, sessionId, onComplete]);

  const total = challenges?.challenges.length ?? 0;
  const currentType = challenges?.challenges[currentIndex];

  if (phase === "error" || camError) {
    return (
      <div className="text-center py-6 space-y-4">
        <div className="text-4xl">📷</div>
        <p className="text-[14px] text-red-600 bg-red-50 border border-red-200 rounded-xl p-3 leading-relaxed">
          ⚠️ {camError || localError}
        </p>
        <button
          type="button"
          onClick={() => void begin()}
          className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-[15px] rounded-xl py-3 transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative w-full aspect-[4/3] bg-black rounded-xl overflow-hidden">
        <video
          ref={videoRef}
          muted
          playsInline
          autoPlay
          className="w-full h-full object-contain"
          style={{ transform: "scaleX(-1)" }}
        />
        {phase === "submitting" && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <p className="text-white text-[14px] animate-pulse">Submitting…</p>
          </div>
        )}
      </div>

      {phase === "running" && total > 0 && (
        <div className="text-center space-y-1">
          <p className="text-[12px] font-medium text-gray-400">
            Challenge {Math.min(currentIndex + 1, total)} of {total}
          </p>
          <p className="text-[18px] font-semibold text-[#1a1a2e]">
            {currentType ? instructionFor(currentType) : "Get ready…"}
          </p>
        </div>
      )}

      {phase === "loading" && (
        <p className="text-[13px] text-gray-400 text-center animate-pulse">Preparing camera…</p>
      )}
    </div>
  );
}
