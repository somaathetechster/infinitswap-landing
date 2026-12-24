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
import { Alert, FilePreview, Flow, IdOutline, Paper, Printing, Result, Safe } from "../../../components/flow/Flow";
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

  const steps = requiresDocumentUpload ? ["ID photo", "Face check", "Selfie"] : ["Face check", "Selfie"];
  const at = (name: string) => steps.indexOf(name);

  if (phase === "attempt_failed") {
    const triesLeft = MAX_ATTEMPTS - attemptsRef.current;
    return (
      <Result sky="afternoon" title="That didn’t go through">
        <p>{errMsg || "We couldn’t verify your identity."}</p>
        <p>
          <b>{triesLeft === 1 ? "You have 1 try left." : `You have ${triesLeft} tries left.`}</b> Find a bright spot,
          facing the light, before you start again.
        </p>
        <button type="button" className="btn" onClick={retry}>
          Try again
        </button>
      </Result>
    );
  }

  if (phase === "failed") {
    const waLink = `https://wa.me/${supportWaNumber}?text=${encodeURIComponent("I need help with identity verification.")}`;
    return (
      <Result sky="night" title="We couldn’t verify you">
        <p>{errMsg || "We couldn’t verify your identity."} Message us and a person will help you finish.</p>
        <a href={waLink} className="btn">
          Get help on WhatsApp
        </a>
      </Result>
    );
  }

  if (phase === "passed") {
    return <Flow sky="morning" title="It’s really you" />;
  }

  if (phase === "creating") {
    return <Flow sky="morning" title="Getting things ready" sub="This takes a few seconds." />;
  }

  if (phase === "document") {
    return (
      <Flow
        sky="morning"
        steps={steps}
        step={at("ID photo")}
        title="First, your ID"
        sub={
          principalType === "MERCHANT_DIRECTOR"
            ? "Take a new photo of your government ID. We compare it with your face to confirm you’re the director."
            : "Take a photo of the side with your picture. We compare it with your face."
        }
      >
        <Paper>
          <div className="field">
            <label className={`drop${referenceImage ? " has" : ""}`}>
              {referenceImage ? <FilePreview file={referenceImage} alt="Your ID photo" /> : <IdOutline />}
              {referenceImage ? "Take it again" : "Take a photo of your ID"}
              <input
                type="file"
                accept="image/jpeg,image/png"
                capture="environment"
                onChange={(event) => {
                  setReferenceImage(event.target.files?.[0] ?? null);
                  setDocumentError(null);
                  setCanRestartSession(false);
                }}
              />
            </label>
            <p className="hint">All four corners showing, no glare. JPG or PNG, up to 5 MB.</p>
          </div>
          <Alert>{documentError}</Alert>
          <div className="btns">
            {canRestartSession && (
              <button type="button" className="btn second" onClick={restartDocumentSession}>
                Start again
              </button>
            )}
            <button
              type="button"
              className="btn"
              onClick={() => void attachReferenceImage()}
              disabled={uploadingDocument || !referenceImage}
            >
              {uploadingDocument ? "Sending your ID…" : "Next, your face"}
            </button>
          </div>
          <p className="hint">Next you’ll be asked to allow the camera. Say yes, or we can’t check it’s you.</p>
          <Safe what="Your ID" />
        </Paper>
      </Flow>
    );
  }

  if (phase === "polling") {
    return (
      <Flow sky="dusk" title="Checking it’s you" sub="Keep this page open. It can take up to a minute and a half.">
        <Printing lines={steps} />
      </Flow>
    );
  }

  return (
    <Flow sky="noon" camera steps={steps} step={at(phase === "liveness" ? "Face check" : "Selfie")}>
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
    </Flow>
  );
}
