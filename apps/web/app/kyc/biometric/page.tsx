"use client";

/**
 * apps/web/app/kyc/biometric/page.tsx
 *
 * Standalone biometric deep-link entry point (opened from the WhatsApp nudge):
 *   .../kyc/biometric?session=<biometricSessionId>&token=<kycToken>&form=<numeric|document>
 *
 * The session already exists server-side (the Node API created it when building
 * the link), so this page runs <BiometricStep> directly against it — NO wizard,
 * NO KYC form re-submit. On PASSED the Node worker promotes the pending KYC to
 * Tier 1 and messages the user on WhatsApp, so this page only confirms completion
 * and sends them back to WhatsApp. On repeated failure, BiometricStep shows its
 * own support-contact screen.
 *
 * (`form` is accepted for forward-compat but unused here: the browser does not
 * submit the KYC form in the deep-link flow — promotion is server-side.)
 */

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import BiometricStep from "../components/BiometricStep";
import { backLabel, Loading, Result, ToWhatsApp } from "../../../components/flow/Flow";
import type { BiometricPrincipalType } from "../lib/biometric";
import { returnTarget } from "../lib/returnLink";
import { forwardableOrigin } from "../lib/origin";

// Infinitswap WhatsApp business number (same value as the main KYC page).
const WA_BUSINESS_NUMBER = "447860028474";

function DeepLinkInner() {
  const params = useSearchParams();
  const session = params.get("session") || "";
  const token = params.get("token") || "";
  const [doneFor, setDoneFor] = useState<BiometricPrincipalType | null>(null);

  const waLink = `https://wa.me/${WA_BUSINESS_NUMBER}?text=${encodeURIComponent("I just completed my identity verification.")}`;
  const origin = params.get("origin");
  const ret = returnTarget(origin, waLink);

  if (!token) {
    return (
      <Result sky="night" title="This link won’t open">
        <p>
          It’s incomplete or it has expired. Type <b>kyc</b> on WhatsApp and we’ll send you a new one. If a business
          sent it to you, ask them for a new link.
        </p>
        <ToWhatsApp href={`https://wa.me/${WA_BUSINESS_NUMBER}?text=kyc`} note={false} />
      </Result>
    );
  }

  if (doneFor === "MERCHANT_DIRECTOR") {
    return (
      <Result sky="morning" from="dusk" title="That’s everything">
        <p>We’ve sent your check to the business account. You can follow the review in the merchant dashboard.</p>
        <p>You can close this page now.</p>
      </Result>
    );
  }

  if (doneFor) {
    return (
      <Result sky="morning" from="dusk" title="It’s really you">
        <p>You’re verified. We’ll confirm on WhatsApp and your account will be ready shortly.</p>
        <ToWhatsApp href={ret.href} label={backLabel(origin)} />
      </Result>
    );
  }

  return (
    <BiometricStep
      token={token}
      initialSessionId={session}
      origin={forwardableOrigin(origin)}
      supportWaNumber={WA_BUSINESS_NUMBER}
      onComplete={(_sessionId, principalType) => setDoneFor(principalType)}
      onFailed={() => {
        /* BiometricStep renders its own support-contact failure screen */
      }}
    />
  );
}

export default function BiometricDeepLinkPage() {
  return (
    <Suspense fallback={<Loading />}>
      <DeepLinkInner />
    </Suspense>
  );
}
