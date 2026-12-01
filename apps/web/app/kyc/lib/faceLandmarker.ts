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
 * The wasm fileset and model are fetched from CDNs; the model is ~3MB and cached
 * by the browser after first load.
 */

import type { FaceLandmarker } from "@mediapipe/tasks-vision";

const TASKS_VERSION = "0.10.14";
const WASM_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VERSION}/wasm`;
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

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
