"use client";

/**
 * apps/web/app/kyc/lib/faceLandmarker.ts
 *
 * Lazy singleton loader for MediaPipe Tasks FaceLandmarker (the current API —
 * NOT the deprecated `@mediapipe/face_mesh` `solutions` API). Runs entirely in
 * the browser; used ONLY to guide the user and decide WHEN to capture a frame.
 * It is not the liveness authority — the sidecar's evaluate_liveness re-checks
 * every submitted frame server-side.
 *
 * The wasm fileset and model (~3MB) are SELF-HOSTED under apps/web/public/mediapipe
 * and served same-origin. They were previously fetched from CDNs (jsdelivr +
 * storage.googleapis.com), which the app's strict CSP (default-src/connect-src
 * 'self') blocked — the load threw "Could not load the face model" and the
 * liveness step died before submitting any frame. Serving them from 'self' is
 * allowed by the CSP, needs no third-party network, and guarantees the wasm
 * matches the installed @mediapipe/tasks-vision version exactly.
 *
 * On upgrading @mediapipe/tasks-vision, refresh these assets: copy wasm/ from
 * node_modules/@mediapipe/tasks-vision/wasm and re-download face_landmarker.task.
 */

import type { FaceLandmarker } from "@mediapipe/tasks-vision";

const WASM_BASE = "/mediapipe/wasm";
const MODEL_URL = "/mediapipe/face_landmarker.task";

let landmarkerPromise: Promise<FaceLandmarker> | null = null;

/**
 * Resolve a VIDEO-mode FaceLandmarker (single face). Tries the GPU delegate and
 * falls back to CPU (some mobile browsers can't init GPU). The promise is cached;
 * a failed load clears the cache so a retry can re-attempt.
 */
export function getFaceLandmarker(): Promise<FaceLandmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const vision = await import("@mediapipe/tasks-vision");
      const fileset = await vision.FilesetResolver.forVisionTasks(WASM_BASE);
      const create = (delegate: "GPU" | "CPU") =>
        vision.FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate },
          runningMode: "VIDEO",
          numFaces: 1,
          // Needed for real head-pose pitch/yaw in livenessDetect.ts. Without it
          // result.facialTransformationMatrixes is empty and the TURN_* gestures
          // fall back to no pose (never satisfied).
          outputFacialTransformationMatrixes: true,
        });
      try {
        return await create("GPU");
      } catch {
        return await create("CPU");
      }
    })().catch((err) => {
      landmarkerPromise = null; // allow a retry on the next attempt
      throw err instanceof Error ? err : new Error("Could not load the face model.");
    });
  }
  return landmarkerPromise;
}
