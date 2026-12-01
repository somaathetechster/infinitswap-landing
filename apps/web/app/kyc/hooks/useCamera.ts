"use client";

/**
 * apps/web/app/kyc/hooks/useCamera.ts
 *
 * Native getUserMedia camera hook (no external camera library). Owns the stream
 * lifecycle and guarantees the stream is stopped on unmount so it never leaks
 * between the liveness and selfie steps.
 */

import { useCallback, useEffect, useRef, useState } from "react";

export interface UseCamera {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  stream: MediaStream | null;
  error: string | null;
  isReady: boolean;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  captureFrame: () => Promise<Blob | null>;
}

const NOT_SUPPORTED =
  "Camera not supported on this browser. Please use Chrome or Safari on a device with a camera.";
const DENIED = "Camera access required. Please allow camera access and try again.";

export function useCamera(): UseCamera {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  const stopCamera = useCallback(() => {
    const s = streamRef.current;
    if (s) s.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStream(null);
    setIsReady(false);
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startCamera = useCallback(async () => {
    setError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError(NOT_SUPPORTED);
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
      });
      streamRef.current = s;
      setStream(s);
      if (videoRef.current) {
        videoRef.current.srcObject = s;
        // Autoplay can require a muted element; the <video> is rendered muted.
        try {
          await videoRef.current.play();
        } catch {
          /* non-fatal: some browsers resolve play() lazily */
        }
      }
      setIsReady(true);
    } catch {
      // Permission denied, device busy, or no camera.
      setError(DENIED);
      setIsReady(false);
    }
  }, []);

  const captureFrame = useCallback(async (): Promise<Blob | null> => {
    const video = videoRef.current;
    if (!video || !streamRef.current) return null;
    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, w, h);
    return new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.85);
    });
  }, []);

  // Stop the camera on unmount — no leak between component mounts.
  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  return { videoRef, stream, error, isReady, startCamera, stopCamera, captureFrame };
}
