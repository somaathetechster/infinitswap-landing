"use client";

/**
 * apps/web/app/kyc/components/SelfieCapture.tsx
 *
 * Live selfie capture → preview → confirm → POST to sidecar /selfie (base64 JSON,
 * per the committed contract). Calls onCapture() after a successful upload.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useCamera } from "../hooks/useCamera";
import { blobToBase64, submitSelfie } from "../lib/biometric";

interface Props {
  sessionId: string;
  captureCredential: string;
  onCapture: () => void;
  onError: (message: string) => void;
}

type State = "preview" | "captured" | "uploading" | "error";

export default function SelfieCapture({ sessionId, captureCredential, onCapture, onError }: Props) {
  const { videoRef, error: camError, startCamera, stopCamera, captureFrame } = useCamera();
  const [state, setState] = useState<State>("preview");
  const [stillUrl, setStillUrl] = useState<string>("");
  const [localError, setLocalError] = useState<string | null>(null);
  const blobRef = useRef<Blob | null>(null);

  useEffect(() => {
    void startCamera();
    // Run once on mount; startCamera is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Revoke any object URL we created.
  useEffect(() => {
    return () => {
      if (stillUrl) URL.revokeObjectURL(stillUrl);
    };
  }, [stillUrl]);

  const takePhoto = useCallback(async () => {
    const blob = await captureFrame();
    if (!blob) {
      setLocalError("Could not capture a photo. Please try again.");
      return;
    }
    blobRef.current = blob;
    if (stillUrl) URL.revokeObjectURL(stillUrl);
    setStillUrl(URL.createObjectURL(blob));
    stopCamera();
    setState("captured");
  }, [captureFrame, stopCamera, stillUrl]);

  const retake = useCallback(() => {
    blobRef.current = null;
    if (stillUrl) URL.revokeObjectURL(stillUrl);
    setStillUrl("");
    setLocalError(null);
    setState("preview");
    void startCamera();
  }, [stillUrl, startCamera]);

  const usePhoto = useCallback(async () => {
    const blob = blobRef.current;
    if (!blob) {
      setState("preview");
      return;
    }
    setState("uploading");
    setLocalError(null);
    try {
      const b64 = await blobToBase64(blob);
      await submitSelfie(sessionId, b64, captureCredential);
      onCapture();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Could not upload your selfie.");
      setState("error");
    }
  }, [sessionId, captureCredential, onCapture]);

  if (camError && state === "preview") {
    return (
      <div className="text-center py-6 space-y-4">
        <div className="text-4xl">📷</div>
        <p className="text-[14px] text-red-600 bg-red-50 border border-red-200 rounded-xl p-3 leading-relaxed">
          ⚠️ {camError}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative w-full aspect-[4/3] bg-black rounded-xl overflow-hidden">
        {state === "captured" || state === "uploading" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={stillUrl} alt="Selfie preview" className="w-full h-full object-contain" style={{ transform: "scaleX(-1)" }} />
        ) : (
          <video
            ref={videoRef}
            muted
            playsInline
            autoPlay
            className="w-full h-full object-contain"
            style={{ transform: "scaleX(-1)" }}
          />
        )}
        {state === "uploading" && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <p className="text-white text-[14px] animate-pulse">Uploading…</p>
          </div>
        )}
      </div>

      <p className="text-[13px] text-gray-500 text-center">
        Position your face in the frame, then take a photo.
      </p>

      {localError && (
        <p className="text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">⚠️ {localError}</p>
      )}

      {state === "preview" && (
        <button
          type="button"
          onClick={() => void takePhoto()}
          className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-[16px] rounded-xl py-3.5 transition-colors"
        >
          Take photo
        </button>
      )}

      {(state === "captured" || state === "error") && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={retake}
            className="flex-1 border border-indigo-200 text-indigo-600 rounded-xl py-3 text-[14px] font-medium hover:bg-indigo-50 transition-colors"
          >
            Retake
          </button>
          <button
            type="button"
            onClick={() => void usePhoto()}
            className="flex-1 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-[14px] rounded-xl py-3 transition-colors"
          >
            Use this photo
          </button>
        </div>
      )}
    </div>
  );
}
