import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

process.env.NEXT_PUBLIC_BIOMETRIC_SIDECAR_URL = "https://biometric.test";
process.env.NEXT_PUBLIC_API_URL = "https://api.test";

const calls = [];
const responses = [];
globalThis.fetch = async (url, options = {}) => {
  calls.push({ url: String(url), options });
  const body = responses.shift() ?? {};
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
};

const biometric = await import("../app/kyc/lib/biometric.ts");

test("capture exchange returns the server-selected customer or merchant principal", async () => {
  responses.push({
    success: true, principalType: "CUSTOMER_USER", reference: null, mode: "FACE_MATCH",
    sessionId: "customer-session-1", status: "CREATED",
    capture: { baseUrl: "https://biometric.test/biometric/session/customer-session-1", credential: "cust-bearer", expiresAt: new Date(Date.now() + 600000).toISOString(), scopes: ["challenges", "verify", "selfie"], authorization: "Bearer" },
  });
  const customer = await biometric.exchangeCapture("customer-link-token", "customer-session-1");
  assert.equal(customer.principalType, "CUSTOMER_USER");
  assert.equal(customer.sessionId, "customer-session-1");
  assert.ok(Date.parse(customer.capture.expiresAt) - Date.now() <= 10 * 60_000);
  assert.equal(calls.at(-1).url, "https://api.test/kyc/biometric/capture");

  responses.push({
    success: true, principalType: "MERCHANT_DIRECTOR", reference: "director-check-1", mode: "LIVENESS_ONLY",
    sessionId: "identity-session-1", status: "CREATED",
    capture: { baseUrl: "https://biometric.test/biometric/session/identity-session-1", credential: "merchant-bearer", expiresAt: new Date(Date.now() + 600000).toISOString(), scopes: ["challenges", "verify", "selfie"], authorization: "Bearer" },
  });
  const merchant = await biometric.exchangeCapture("ic1-signed-link-token");
  assert.equal(merchant.principalType, "MERCHANT_DIRECTOR");
  assert.equal(merchant.reference, "director-check-1");
  assert.equal(merchant.sessionId, "identity-session-1");
  assert.ok(Date.parse(merchant.capture.expiresAt) - Date.now() <= 10 * 60_000);
});

test("all browser capture calls use the exchanged bearer, never a shared key", async () => {
  calls.length = 0;
  responses.push({ challenge_sequence_id: "seq-1", challenges: ["BLINK"] });
  await biometric.getChallenges("identity-session-1", "merchant-bearer");
  await biometric.submitFrames("identity-session-1", "seq-1", ["frame"], "merchant-bearer");
  await biometric.submitSelfie("identity-session-1", "selfie", "merchant-bearer");
  assert.equal(calls.length, 3);
  for (const call of calls) {
    assert.equal(call.options.headers.Authorization, "Bearer merchant-bearer");
    assert.equal(call.options.headers["X-Biometric-Key"], undefined);
  }
  const source = fs.readFileSync(new URL("../app/kyc/lib/biometric.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /NEXT_PUBLIC_BIOMETRIC_KEY|X-Biometric-Key/);
});

test("merchant status polling targets its identity-check reference; customer poll path remains", async () => {
  responses.push({ success: true, status: "PASSED", reasonCode: null, completedAt: new Date().toISOString() });
  const merchant = await biometric.pollIdentityCheckResult("ic1-link-token", "director-check-1");
  assert.equal(merchant.status, "PASSED");
  assert.match(calls.at(-1).url, /\/kyc\/biometric\/identity-check\/director-check-1\/result\?token=/);

  responses.push({ success: true, status: "PROCESSING" });
  const customer = await biometric.pollResult("customer-link-token", "customer-session-1");
  assert.equal(customer.status, "PROCESSING");
  assert.match(calls.at(-1).url, /\/kyc\/biometric\/session\/customer-session-1\/result\?token=/);
});

test("the shared capture UI branches by the exchanged principal type", () => {
  const step = fs.readFileSync(new URL("../app/kyc/components/BiometricStep.tsx", import.meta.url), "utf8");
  const page = fs.readFileSync(new URL("../app/kyc/biometric/page.tsx", import.meta.url), "utf8");
  assert.match(step, /principalType === "CUSTOMER_USER"/);
  assert.match(step, /principalType === "MERCHANT_DIRECTOR"/);
  assert.match(step, /pollIdentityCheckResult\(token, identityReference\)/);
  assert.match(page, /doneFor === "MERCHANT_DIRECTOR"/);
  assert.match(page, /return to the merchant dashboard/i);
});
