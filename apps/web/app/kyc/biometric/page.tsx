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
import type { BiometricPrincipalType } from "../lib/biometric";
import { returnTarget } from "../lib/returnLink";
import { forwardableOrigin } from "../lib/origin";

// Infinitswap WhatsApp business number (same value as the main KYC page).
const WA_BUSINESS_NUMBER = "447860028474";

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f0f4f8] flex items-center justify-center p-4">
      <div className="w-full max-w-[440px] bg-white rounded-2xl shadow-[0_4px_32px_rgba(0,0,0,0.10)] p-8">
        <div className="mb-6">
          <p className="text-[22px] font-bold text-[#1a1a2e] leading-none">Infinitswap</p>
          <p className="text-[13px] text-gray-400 mt-1">Identity Verification</p>
        </div>
        {children}
      </div>
    </div>
  );
}

function DeepLinkInner() {
  const params = useSearchParams();
  const session = params.get("session") || "";
  const token = params.get("token") || "";
  const [doneFor, setDoneFor] = useState<BiometricPrincipalType | null>(null);

  const waLink = `https://wa.me/${WA_BUSINESS_NUMBER}?text=${encodeURIComponent("I just completed my identity verification.")}`;
  const ret = returnTarget(params.get("origin"), waLink);

  if (!token) {
    return (
      <Card>
        <div className="text-center py-6">
          <div className="text-5xl mb-4">⚠️</div>
          <h3 className="text-[18px] font-semibold text-[#1a1a2e] mb-2">Link Unavailable</h3>
          <p className="text-[14px] text-gray-500 leading-relaxed">
            This verification link is incomplete or has expired. Please return to WhatsApp and type{" "}
            <strong>kyc</strong> to get a new one.
          </p>
        </div>
      </Card>
    );
  }

  if (doneFor) {
    return (
      <Card>
        <div className="text-center py-6">
          <div className="text-5xl mb-4">✅</div>
          <h3 className="text-[18px] font-semibold text-emerald-600 mb-2">
            {doneFor === "MERCHANT_DIRECTOR" ? "Director verification submitted" : "Verification Complete"}
          </h3>
          {doneFor === "MERCHANT_DIRECTOR" ? (
            <p className="text-[14px] text-gray-500 leading-relaxed">
              Your identity check has been sent to the merchant platform. You can close this page and
              return to the merchant dashboard to follow the review.
            </p>
          ) : (
            <>
              <p className="text-[14px] text-gray-500 mb-6 leading-relaxed">
                Your identity has been verified. We&apos;ll confirm on WhatsApp and your account will be
                activated shortly.
              </p>
              <a href={ret.href} className={ret.className}>
                {ret.label}
              </a>
              <p className="text-[12px] text-gray-400 mt-3">You can close this page after tapping above.</p>
            </>
          )}
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="text-[18px] font-semibold text-[#1a1a2e] mb-4">Verify Your Identity 🛡️</h2>
      <BiometricStep
        token={token}
        initialSessionId={session}
        origin={forwardableOrigin(params.get("origin"))}
        supportWaNumber={WA_BUSINESS_NUMBER}
        onComplete={(_sessionId, principalType) => setDoneFor(principalType)}
        onFailed={() => {
          /* BiometricStep renders its own support-contact failure screen */
        }}
      />
    </Card>
  );
}

export default function BiometricDeepLinkPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f0f4f8] flex items-center justify-center">
          <p className="text-gray-400 text-sm">Loading…</p>
        </div>
      }
    >
      <DeepLinkInner />
    </Suspense>
  );
}
