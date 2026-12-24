/**
 * apps/web/app/kyc/lib/biometric.ts
 *
 * Browser-side client for the biometric KYC flow, built against the COMMITTED
 * contract (infinitswap/apps/biometric/API_CONTRACT.md), which differs from the
 * original Phase 3 brief in two ways that matter here:
 *   - the sidecar /challenges returns challenge TYPE STRINGS (not objects with
 *     instruction text), so instruction copy lives client-side (below);
 *   - the sidecar /verify and /selfie take BASE64 JSON, not multipart File[].
 *
 * Session lifecycle (create, enqueue, result) goes through the Node API; the
 * heavy frame/selfie payloads go directly to the sidecar.
 */

const SIDECAR_URL = process.env.NEXT_PUBLIC_BIOMETRIC_SIDECAR_URL || "";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://infinitswap-api.onrender.com";

export function sidecarConfigured(): boolean {
  return SIDECAR_URL.length > 0;
}

/** Terminal result statuses the browser stops polling on. */
export const TERMINAL_STATUSES = new Set(["PASSED", "FAILED", "ERROR", "EXPIRED", "MANUAL_REVIEW_REQUIRED"]);

export type BiometricPrincipalType = "CUSTOMER_USER" | "MERCHANT_DIRECTOR";

export interface CaptureAccess {
  baseUrl: string;
  credential: string;
  expiresAt: string;
  scopes: string[];
  authorization: "Bearer";
}

/**
 * Client-side instruction copy per challenge type. The committed sidecar returns
 * only the type string, so the human-readable prompt is mapped here.
 */
const CHALLENGE_INSTRUCTIONS: Record<string, string> = {
  TURN_LEFT: "Slowly turn your head to the left",
  TURN_RIGHT: "Slowly turn your head to the right",
  TURN_UP: "Gently tilt your head up",
  TURN_DOWN: "Gently tilt your head down",
  BLINK: "Blink slowly, twice",
  HOLD_STILL: "Hold still and look at the camera",
  RETURN_CENTER: "Face the camera straight on",
};

export function instructionFor(type: string): string {
  return CHALLENGE_INSTRUCTIONS[type] ?? "Follow the on-screen prompt";
}

/** Convert a Blob to a raw base64 string (no data-URL prefix). */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not read captured image."));
    reader.readAsDataURL(blob);
  });
}

function sidecarHeaders(json: boolean, credential: string): Record<string, string> {
  const h: Record<string, string> = { Authorization: `Bearer ${credential}` };
  if (json) h["Content-Type"] = "application/json";
  return h;
}

// ── Sidecar calls (direct) ───────────────────────────────────────────────────

export interface ChallengeList {
  challenge_sequence_id: string;
  challenges: string[];
}

export async function getChallenges(sessionId: string, credential: string): Promise<ChallengeList> {
  const res = await fetch(
    `${SIDECAR_URL}/biometric/session/${encodeURIComponent(sessionId)}/challenges`,
    { headers: sidecarHeaders(false, credential) },
  );
  if (!res.ok) throw new Error(`Could not load verification challenges (${res.status}).`);
  const data = (await res.json()) as Partial<ChallengeList>;
  return {
    challenge_sequence_id: data.challenge_sequence_id ?? "",
    challenges: Array.isArray(data.challenges) ? data.challenges : [],
  };
}

export async function submitFrames(
  sessionId: string,
  challengeSequenceId: string,
  framesB64: string[],
  credential: string,
): Promise<void> {
  const res = await fetch(
    `${SIDECAR_URL}/biometric/session/${encodeURIComponent(sessionId)}/verify`,
    {
      method: "POST",
      headers: sidecarHeaders(true, credential),
      body: JSON.stringify({ challenge_sequence_id: challengeSequenceId, frames: framesB64 }),
    },
  );
  if (!res.ok) throw new Error(`Liveness submission failed (${res.status}).`);
}

export async function submitSelfie(sessionId: string, selfieB64: string, credential: string): Promise<void> {
  const res = await fetch(
    `${SIDECAR_URL}/biometric/session/${encodeURIComponent(sessionId)}/selfie`,
    {
      method: "POST",
      headers: sidecarHeaders(true, credential),
      body: JSON.stringify({ selfie: selfieB64 }),
    },
  );
  if (!res.ok) throw new Error(`Selfie submission failed (${res.status}).`);
}

// ── Node API calls (session lifecycle) ───────────────────────────────────────

interface NodeEnvelope {
  success?: boolean;
  message?: string;
  sessionId?: string;
  expiresAt?: string | null;
  status?: string;
  faceMatchScore?: number | null;
  spoofScore?: number | null;
  failureReason?: string | null;
  processedAt?: string | null;
  reasonCode?: string | null;
  completedAt?: string | null;
  principalType?: BiometricPrincipalType;
  reference?: string | null;
  mode?: "FACE_MATCH" | "LIVENESS_ONLY" | "SELF_CAPTURE";
  // Whether the capture UI must collect a fresh ID image before liveness. The
  // engine owns this decision now (customers always; SELF_CAPTURE directors too).
  requiresDocumentUpload?: boolean;
  capture?: CaptureAccess;
}

export interface CreateSessionResult {
  sessionId: string;
  expiresAt: string | null;
  status: string;
  principalType: BiometricPrincipalType;
  capture: CaptureAccess;
}

export class BiometricUploadError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "BiometricUploadError";
    this.status = status;
  }
}

export async function createSession(token: string, origin?: "web"): Promise<CreateSessionResult> {
  const res = await fetch(`${API_BASE}/kyc/biometric/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, ...(origin ? { origin } : {}) }),
  });
  const data = (await res.json()) as NodeEnvelope;
  if (!res.ok || !data.success || !data.sessionId) {
    throw new Error(data.message || `Could not start verification (${res.status}).`);
  }
  if (!data.capture) throw new Error("Capture authorization was not returned.");
  return {
    sessionId: data.sessionId,
    expiresAt: data.expiresAt ?? null,
    status: data.status ?? "CREATED",
    principalType: data.principalType ?? "CUSTOMER_USER",
    capture: data.capture,
  };
}

export interface CaptureExchangeResult {
  principalType: BiometricPrincipalType;
  reference: string | null;
  mode: "FACE_MATCH" | "LIVENESS_ONLY" | "SELF_CAPTURE";
  requiresDocumentUpload: boolean;
  sessionId: string;
  status: string;
  capture: CaptureAccess;
}

/** Exchange a customer/merchant link token for a browser-scoped capture bearer. */
export async function exchangeCapture(token: string, sessionId?: string, origin?: "web"): Promise<CaptureExchangeResult> {
  const res = await fetch(`${API_BASE}/kyc/biometric/capture`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, ...(sessionId ? { sessionId } : {}), ...(origin ? { origin } : {}) }),
  });
  const data = (await res.json()) as NodeEnvelope;
  if (!res.ok || !data.success || !data.principalType || !data.sessionId || !data.capture) {
    throw new Error(data.message || `Could not open verification (${res.status}).`);
  }
  return {
    principalType: data.principalType,
    reference: data.reference ?? null,
    mode: data.mode ?? "LIVENESS_ONLY",
    // Back-compat: an engine that predates this field keeps the old behaviour —
    // customers upload a fresh reference, directors go straight to liveness.
    requiresDocumentUpload: data.requiresDocumentUpload ?? data.principalType === "CUSTOMER_USER",
    sessionId: data.sessionId,
    status: data.status ?? "CREATED",
    capture: data.capture,
  };
}

/**
 * Upload the Tier-1 ID document (multipart) to the Node API, which stores it in
 * B2 and records it on the user. Returns the stored URL. The browser does not set
 * Content-Type — the browser adds the multipart boundary itself.
 */
export async function uploadDocument(token: string, file: File, docType: string, origin?: "web"): Promise<{ url: string }> {
  const fd = new FormData();
  fd.append("token", token);
  fd.append("docType", docType);
  fd.append("document", file);
  if (origin) fd.append("origin", origin);
  const res = await fetch(`${API_BASE}/kyc/document`, { method: "POST", body: fd });
  const data = (await res.json()) as { success?: boolean; url?: string; message?: string };
  if (!res.ok || !data.success) {
    throw new Error(data.message || `Document upload failed (${res.status}).`);
  }
  return { url: data.url || "" };
}

/** Upload this biometric session's own face-match reference image. */
export async function uploadBiometricReferenceDocument(
  token: string,
  sessionId: string,
  file: File,
): Promise<void> {
  const fd = new FormData();
  fd.append("token", token);
  fd.append("document", file);
  const res = await fetch(
    `${API_BASE}/kyc/biometric/session/${encodeURIComponent(sessionId)}/document`,
    { method: "POST", body: fd },
  );
  const data = (await res.json()) as { success?: boolean; message?: string };
  if (!res.ok || !data.success) {
    throw new BiometricUploadError(
      data.message || `Could not upload your ID image (${res.status}).`,
      res.status,
    );
  }
}

/**
 * Upload a SELF_CAPTURE merchant-director session's fresh face-match reference
 * image. The director twin of uploadBiometricReferenceDocument: it targets the
 * identity-check reference endpoint (authenticated by the ic1 link token) rather
 * than the customer session endpoint, and names the file for the director flow.
 */
export async function uploadIdentityCheckReferenceDocument(
  token: string,
  reference: string,
  file: File,
): Promise<void> {
  const fd = new FormData();
  fd.append("token", token);
  fd.append("document", file, `director-id-${reference}.jpg`);
  const res = await fetch(
    `${API_BASE}/kyc/biometric/identity-check/${encodeURIComponent(reference)}/document`,
    { method: "POST", body: fd },
  );
  const data = (await res.json()) as { success?: boolean; message?: string };
  if (!res.ok || !data.success) {
    throw new BiometricUploadError(
      data.message || `Could not upload your ID image (${res.status}).`,
      res.status,
    );
  }
}

/**
 * Start another attempt for a SELF_CAPTURE director check. Resets the server-side
 * sidecar session + row and returns a fresh capture context — the director twin of
 * the customer retry (which re-creates a session via exchangeCapture).
 */
export async function restartIdentityCheckCapture(token: string, reference: string, origin?: "web"): Promise<CaptureExchangeResult> {
  const res = await fetch(
    `${API_BASE}/kyc/biometric/identity-check/${encodeURIComponent(reference)}/restart`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, ...(origin ? { origin } : {}) }),
    },
  );
  const data = (await res.json()) as NodeEnvelope;
  if (!res.ok || !data.success || !data.principalType || !data.sessionId || !data.capture) {
    throw new Error(data.message || `Could not restart verification (${res.status}).`);
  }
  return {
    principalType: data.principalType,
    reference: data.reference ?? reference,
    mode: data.mode ?? "SELF_CAPTURE",
    requiresDocumentUpload: data.requiresDocumentUpload ?? true,
    sessionId: data.sessionId,
    status: data.status ?? "CREATED",
    capture: data.capture,
  };
}

export async function enqueueVerification(token: string, sessionId: string): Promise<void> {
  const res = await fetch(
    `${API_BASE}/kyc/biometric/session/${encodeURIComponent(sessionId)}/enqueue`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    },
  );
  const data = (await res.json()) as NodeEnvelope;
  if (!res.ok || !data.success) {
    throw new Error(data.message || `Could not queue verification (${res.status}).`);
  }
}

export interface ResultData {
  status: string;
  faceMatchScore: number | null;
  spoofScore: number | null;
  failureReason: string | null;
  processedAt: string | null;
}

export async function pollResult(token: string, sessionId: string): Promise<ResultData> {
  const res = await fetch(
    `${API_BASE}/kyc/biometric/session/${encodeURIComponent(sessionId)}/result?token=${encodeURIComponent(token)}`,
    { headers: { Accept: "application/json" } },
  );
  const data = (await res.json()) as NodeEnvelope;
  if (!res.ok || !data.success) {
    throw new Error(data.message || `Could not read verification status (${res.status}).`);
  }
  return {
    status: data.status ?? "ERROR",
    faceMatchScore: data.faceMatchScore ?? null,
    spoofScore: data.spoofScore ?? null,
    failureReason: data.failureReason ?? null,
    processedAt: data.processedAt ?? null,
  };
}

export async function pollIdentityCheckResult(token: string, reference: string): Promise<ResultData> {
  const res = await fetch(
    `${API_BASE}/kyc/biometric/identity-check/${encodeURIComponent(reference)}/result?token=${encodeURIComponent(token)}`,
    { headers: { Accept: "application/json" } },
  );
  const data = (await res.json()) as NodeEnvelope;
  if (!res.ok || !data.success) {
    throw new Error(data.message || `Could not read verification status (${res.status}).`);
  }
  return {
    status: data.status ?? "ERROR",
    faceMatchScore: null,
    spoofScore: null,
    failureReason: data.reasonCode ?? null,
    processedAt: data.completedAt ?? null,
  };
}
