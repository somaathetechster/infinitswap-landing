"use client";

/**
 * apps/web/app/kyc/components/BiometricStep.tsx
 *
 * Customer flow: create session → upload its own ID reference → liveness → selfie
 * → enqueue status-sync → poll result. Merchant directors now run the SAME fresh
 * capture-and-match: a SELF_CAPTURE session also uploads a fresh ID reference
 * (requiresDocumentUpload) before liveness, differing only in the upload endpoint
 * (identity-check reference) and that the director result is polled, not enqueued.
 *
 * NOTE vs the Phase 3 brief: the brief polled /result but never enqueued the
 * worker. Without the enqueue the Node Postgres row never syncs from the sidecar
 * and polling would always time out (and the KYC gate could never read PASSED),
 * so the enqueue call is added after the selfie, before polling.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import LivenessChallenge from "./LivenessChallenge";
import SelfieCapture from "./SelfieCapture";
import {
  enqueueVerification,
  exchangeCapture,
  pollIdentityCheckResult,
  pollResult,
  TERMINAL_STATUSES,
  type BiometricPrincipalType,
  BiometricUploadError,
  uploadBiometricReferenceDocument,
  uploadIdentityCheckReferenceDocument,
  restartIdentityCheckCapture,
} from "../lib/biometric";

interface Props {
  token: string;
  onComplete: (sessionId: string, principalType: BiometricPrincipalType) => void;
  onFailed: () => void;
  supportWaNumber: string;
  /**
   * When provided (deep-link entry), the session already exists server-side.
   * Customers still upload a fresh biometric reference before capture; merchant
   * director sessions continue directly to their existing liveness step.
   */
  initialSessionId?: string;
  /**
   * "web" when the portal was opened from web chat (origin=web in the page URL);
   * forwarded on the session calls so the API can route the user back. Anything
   * other than the exact "web" is dropped upstream and never reaches here.
   */
  origin?: "web";
}

type Phase = "creating" | "document" | "liveness" | "selfie" | "polling" | "passed" | "failed" | "attempt_failed";

const MAX_ATTEMPTS = 3;
const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 90_000;

// Map the sidecar/Node failure_reason (and terminal status) to user-facing copy.
// The backend already returns these on a FAILED result; we were discarding them.
const FRIENDLY_FAILURE: Record<string, string> = {
  FACE_NO_MATCH: "Your selfie didn’t match your ID photo. Make sure your face is clearly visible and well-lit.",
  DOCUMENT_FACE_NOT_FOUND: "We couldn’t clearly detect a face. Use good lighting and keep your whole face in the frame.",
  LIVENESS_TIMEOUT: "The liveness check didn’t finish in time.",
  LIVENESS_REPLAY_DETECTED: "The liveness check couldn’t be verified. Please try again.",
  INCONCLUSIVE: "We couldn’t confirm the result.",
  INTERNAL_ERROR: "Something went wrong on our side.",
};

function friendlyFailure(status: string, reason: string | null): string {
  if (reason && FRIENDLY_FAILURE[reason]) return FRIENDLY_FAILURE[reason];
  if (status === "EXPIRED") return "This verification session expired.";
  if (status === "ERROR") return "Something went wrong on our side.";
  return "We couldn’t verify your identity.";
}

export default function BiometricStep({ token, onComplete, onFailed, supportWaNumber, initialSessionId, origin }: Props) {
  const [phase, setPhase] = useState<Phase>("creating");
  const [sessionId, setSessionId] = useState("");
  const [principalType, setPrincipalType] = useState<BiometricPrincipalType | null>(null);
  const [requiresDocumentUpload, setRequiresDocumentUpload] = useState(false);
  const [identityReference, setIdentityReference] = useState<string | null>(null);
  const [captureCredential, setCaptureCredential] = useState("");
  const [referenceImage, setReferenceImage] = useState<File | null>(null);
  const [documentError, setDocumentError] = useState<string | null>(null);
  const [canRestartSession, setCanRestartSession] = useState(false);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const attemptsRef = useRef(1);
  const createdForAttempt = useRef(0);

  // Record a failure. When attempts remain, surface it and WAIT for the user to
  // tap "Try again" — we must never silently restart a new session (that looked
  // to the user like an unexplained loop). Once the attempt budget is spent, fail
  // terminally and hand off to the contact-support screen.
  const registerFailure = useCallback(
    (msg: string) => {
      setErrMsg(msg);
      // Directors now run the same fresh capture-and-match as customers, so they
      // get the same attempt budget: retry until MAX_ATTEMPTS is spent, then fall
      // through to the contact-support / manual-review screen on the final failure.
      if (attemptsRef.current >= MAX_ATTEMPTS) {
        setPhase("failed");
        onFailed();
      } else {
        setPhase("attempt_failed");
      }
    },
    [onFailed],
  );

  // User-initiated retry: spend one attempt and create a fresh session.
  const retry = useCallback(() => {
    attemptsRef.current += 1;
    setErrMsg(null);
    setReferenceImage(null);
    setDocumentError(null);
    setCanRestartSession(false);
    setPhase("creating");
  }, []);

  // A legacy session may already have started liveness against its old Tier 1
  // image. The sidecar correctly refuses a new reference at that point; start a
  // fresh customer session and keep the selected biometric image for retry.
  const restartDocumentSession = useCallback(() => {
    if (attemptsRef.current >= MAX_ATTEMPTS) {
      registerFailure("This verification session has already started. Please request a new verification link.");
      return;
    }
    attemptsRef.current += 1;
    setErrMsg(null);
    setDocumentError(null);
    setCanRestartSession(false);
    setPhase("creating");
  }, [registerFailure]);

  const attachReferenceImage = useCallback(async () => {
    if (!sessionId || !referenceImage) {
      setDocumentError("Please take or upload a clear photo of your ID.");
      return;
    }
    if (!["image/jpeg", "image/png"].includes(referenceImage.type) || referenceImage.size > 5 * 1024 * 1024) {
      setDocumentError("Choose a JPG or PNG image no larger than 5 MB.");
      return;
    }
    setUploadingDocument(true);
    setDocumentError(null);
    setCanRestartSession(false);
    try {
      // Principal-aware upload: a SELF_CAPTURE director uploads against the
      // identity-check reference endpoint; a customer against its session.
      if (principalType === "MERCHANT_DIRECTOR") {
        if (!identityReference) throw new Error("Could not upload your ID image.");
        await uploadIdentityCheckReferenceDocument(token, identityReference, referenceImage);
      } else {
        await uploadBiometricReferenceDocument(token, sessionId, referenceImage);
      }
      setPhase("liveness");
    } catch (err) {
      setDocumentError(err instanceof Error ? err.message : "Could not upload your ID image.");
      // The "start a fresh session" recovery is a customer-only affordance: a
      // director session is created server-side from KYB, so restarting from the
      // browser can't re-mint it. Director upload errors surface and (on a
      // terminal failure) hand off to support via registerFailure elsewhere.
      setCanRestartSession(
        principalType === "CUSTOMER_USER" && err instanceof BiometricUploadError && err.status === 409,
      );
    } finally {
      setUploadingDocument(false);
    }
  }, [referenceImage, sessionId, token, principalType, identityReference]);

  // Create a session whenever we (re)enter "creating". Guarded so it runs once
  // per attempt even if the effect re-fires.
  useEffect(() => {
    if (phase !== "creating") return;
    if (createdForAttempt.current === attemptsRef.current) return;
    createdForAttempt.current = attemptsRef.current;

    let cancelled = false;
    (async () => {
      try {
        // On a director RETRY, reset the existing identity-check session server-side
        // (fresh sidecar session, same reference) rather than re-exchanging, which
        // would hand back the spent session. Customers (and every first attempt)
        // exchange normally — for customers that mints a brand-new session.
        const context =
          principalType === "MERCHANT_DIRECTOR" && attemptsRef.current > 1 && identityReference
            ? await restartIdentityCheckCapture(token, identityReference, origin)
            : await exchangeCapture(token, attemptsRef.current === 1 ? initialSessionId : undefined, origin);
        if (cancelled) return;
        setSessionId(context.sessionId);
        setPrincipalType(context.principalType);
        setRequiresDocumentUpload(context.requiresDocumentUpload);
        setIdentityReference(context.reference);
        setCaptureCredential(context.capture.credential);
        setErrMsg(null);
        // The engine decides whether a fresh ID image is collected first. This is
        // true for customers and for SELF_CAPTURE directors (uniform fresh capture),
        // false for legacy FACE_MATCH/LIVENESS_ONLY director sessions.
        setPhase(context.requiresDocumentUpload ? "document" : "liveness");
      } catch (err) {
        if (cancelled) return;
        registerFailure(err instanceof Error ? err.message : "Could not start verification.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [phase, token, initialSessionId, registerFailure, principalType, identityReference, origin]);

  // Enqueue + poll once we reach "polling".
  useEffect(() => {
    if (phase !== "polling" || !sessionId || !principalType) return;
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | null = null;
    const startedAt = Date.now();

    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };

    (async () => {
      if (principalType === "CUSTOMER_USER") {
        try {
          await enqueueVerification(token, sessionId);
        } catch (err) {
          if (!cancelled) registerFailure(err instanceof Error ? err.message : "Could not queue verification.");
          return;
        }
      }

      const tick = async () => {
        if (cancelled) return;
        if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
          stop();
          registerFailure("Verification timed out. Please try again.");
          return;
        }
        try {
          const r = principalType === "MERCHANT_DIRECTOR"
            ? (identityReference ? await pollIdentityCheckResult(token, identityReference) : null)
            : await pollResult(token, sessionId);
          if (!r) {
            stop();
            registerFailure("Could not read verification status.");
            return;
          }
          if (cancelled) return;
          if (r.status === "PASSED") {
            stop();
            setPhase("passed");
            onComplete(sessionId, principalType);
          } else if (TERMINAL_STATUSES.has(r.status)) {
            stop();
            registerFailure(friendlyFailure(r.status, r.failureReason));
          }
          // otherwise still in progress — keep polling
        } catch {
          // transient read error — keep polling until timeout
        }
      };

      await tick();
      if (!cancelled) timer = setInterval(() => void tick(), POLL_INTERVAL_MS);
    })();

    return () => {
      cancelled = true;
      stop();
    };
  }, [phase, sessionId, token, principalType, identityReference, onComplete, registerFailure]);

  if (phase === "attempt_failed") {
    const triesLeft = MAX_ATTEMPTS - attemptsRef.current;
    return (
      <div className="text-center py-6 space-y-4">
        <div className="text-4xl">🙁</div>
        <h3 className="text-[17px] font-semibold text-[#1a1a2e]">Verification didn’t pass</h3>
        <p className="text-[13px] text-gray-500 leading-relaxed">
          {errMsg || "We couldn’t verify your identity."}
        </p>
        <p className="text-[12px] text-gray-400">
          Attempt {attemptsRef.current} of {MAX_ATTEMPTS} · {triesLeft} {triesLeft === 1 ? "try" : "tries"} left
        </p>
        <button
          type="button"
          onClick={retry}
          className="inline-block w-full bg-indigo-500 hover:bg-indigo-600 text-white text-[15px] font-semibold rounded-xl py-3.5 text-center transition-colors"
        >
          Try again
        </button>
      </div>
    );
  }

  if (phase === "failed") {
    const waLink = `https://wa.me/${supportWaNumber}?text=${encodeURIComponent("I need help with identity verification.")}`;
    return (
      <div className="text-center py-6 space-y-4">
        <div className="text-4xl">⚠️</div>
        <h3 className="text-[17px] font-semibold text-[#1a1a2e]">Verification unsuccessful</h3>
        <p className="text-[13px] text-gray-500 leading-relaxed">
          {errMsg || "We couldn’t verify your identity."} Please contact support to continue.
        </p>
        <a
          href={waLink}
          className="inline-block w-full bg-[#25D366] text-white text-[15px] font-semibold rounded-xl py-3.5 text-center hover:bg-[#1fba58] transition-colors"
        >
          Contact support →
        </a>
      </div>
    );
  }

  if (phase === "passed") {
    return (
      <div className="text-center py-8 space-y-3">
        <div className="text-5xl">✅</div>
        <h3 className="text-[17px] font-semibold text-emerald-600">Identity verified</h3>
        <p className="text-[13px] text-gray-500">You can continue to the final step.</p>
      </div>
    );
  }

  if (phase === "creating") {
    return <p className="text-[13px] text-gray-400 text-center py-10 animate-pulse">Starting secure verification…</p>;
  }

  if (phase === "document") {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-[16px] font-semibold text-[#1a1a2e] text-center">Upload an ID photo for face matching</h3>
          <p className="text-[13px] text-gray-500 text-center mt-2">
            {principalType === "MERCHANT_DIRECTOR"
              ? "Take a fresh photo of your government ID. We match it against your live selfie to confirm you are the director."
              : "This image is collected for this biometric check and is separate from your Tier 1 verification."}
          </p>
        </div>
        {referenceImage && (
          <p className="text-[13px] text-gray-600 bg-gray-50 border border-gray-200 rounded-xl p-3">Selected: {referenceImage.name}</p>
        )}
        <label className="block w-full px-3.5 py-4 border-[1.5px] border-dashed border-gray-300 rounded-xl bg-gray-50 text-[14px] text-gray-600 hover:bg-gray-100 text-center cursor-pointer">
          {referenceImage ? "Take another photo or choose a different image" : "Take a photo or choose an ID image"}
          <input
            type="file"
            className="hidden"
            accept="image/jpeg,image/png"
            capture="environment"
            onChange={(event) => {
              setReferenceImage(event.target.files?.[0] ?? null);
              setDocumentError(null);
              setCanRestartSession(false);
            }}
          />
        </label>
        {documentError && <p role="alert" className="text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">⚠️ {documentError}</p>}
        {canRestartSession && (
          <button type="button" onClick={restartDocumentSession}
            className="w-full border border-indigo-200 text-indigo-600 rounded-xl py-3 text-[14px] font-medium hover:bg-indigo-50 transition-colors">
            Start a fresh verification session
          </button>
        )}
        <button type="button" onClick={() => void attachReferenceImage()} disabled={uploadingDocument || !referenceImage}
          className="w-full bg-indigo-500 hover:bg-indigo-600 disabled:bg-indigo-300 text-white font-semibold text-[16px] rounded-xl py-3.5 transition-colors">
          {uploadingDocument ? "Uploading securely…" : "Continue to liveness check"}
        </button>
      </div>
    );
  }

  if (phase === "polling") {
    return (
      <div className="text-center py-10 space-y-3">
        <div className="w-10 h-10 border-[3px] border-indigo-200 border-t-indigo-500 rounded-full animate-spin mx-auto" />
        <p className="text-[14px] text-gray-500">Verifying your identity…</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-[16px] font-semibold text-[#1a1a2e] text-center">
        {phase === "liveness" ? "Liveness check" : "Take a selfie"}
      </h3>
      {phase === "liveness" ? (
        <LivenessChallenge
          key={sessionId}
          sessionId={sessionId}
          captureCredential={captureCredential}
          onComplete={(passed) => (passed ? setPhase("selfie") : registerFailure("Liveness check did not pass."))}
          onError={(msg) => registerFailure(msg)}
        />
      ) : (
        <SelfieCapture
          key={sessionId}
          sessionId={sessionId}
          captureCredential={captureCredential}
          onCapture={() => setPhase("polling")}
          onError={(msg) => registerFailure(msg)}
        />
      )}
    </div>
  );
}
