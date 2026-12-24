"use client";

/**
 * apps/web/app/kyc/components/SelfieCapture.tsx
 *
 * Live selfie capture → preview → confirm → POST to sidecar /selfie (base64 JSON,
 * per the committed contract). Calls onCapture() after a successful upload.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useCamera } from "../hooks/useCamera";
import { Alert, FaceWindow } from "../../../components/flow/Flow";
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
      <>
        <h1 className="askline">We can’t see you yet</h1>
        <Alert>{camError}</Alert>
        <button type="button" className="btn" onClick={() => void startCamera()}>
          Try again
        </button>
      </>
    );
  }

  const taken = state !== "preview";

  return (
    <>
      <h1 className="askline">{taken ? "Is your face clear?" : "Now a selfie"}</h1>
      <FaceWindow done={taken ? 1 : 0} cover={state === "uploading" ? "Sending…" : undefined}>
        {taken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={stillUrl} alt="Your selfie" />
        ) : (
          <video ref={videoRef} muted playsInline autoPlay />
        )}
      </FaceWindow>
      <p className="count">{taken ? "No blur, no shadow, nothing covering it." : "Look straight at the camera."}</p>

      <Alert>{localError}</Alert>

      {state === "preview" && (
        <button type="button" className="btn" onClick={() => void takePhoto()}>
          Take the photo
        </button>
      )}

      {(state === "captured" || state === "error") && (
        <div className="btns side">
          <button type="button" className="btn second" onClick={retake}>
            Retake
          </button>
          <button type="button" className="btn" onClick={() => void usePhoto()}>
            Use this one
          </button>
        </div>
      )}
    </>
  );
}
