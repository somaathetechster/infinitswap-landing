"use client";

/**
 * apps/web/app/kyc/components/KycWizard.tsx
 *
 * 3-step shell shared by both Tier-1 forms:
 *   1. Personal Information  (the form's existing fields — passed in)
 *   2. Identity Verification (BiometricStep)
 *   3. Review & Submit       (read-only summary + submit)
 *
 * The form keeps ALL its own state/validation/submit; this shell only controls
 * navigation and holds the verified biometricSessionId. Back navigation never
 * clears a sessionId already obtained, and never re-runs biometrics.
 */

import { useState } from "react";
import BiometricStep from "./BiometricStep";

interface Props {
  token: string;
  supportWaNumber: string;
  /** Step 1 content — the form's existing input fields. */
  formFields: React.ReactNode;
  /** Returns an error string if step 1 is incomplete/invalid, else null. */
  validateStep1: () => string | null;
  /** Step 3 read-only summary of what the user entered. */
  review: React.ReactNode;
  /** Perform the real submit with the verified biometric session id. */
  onSubmit: (biometricSessionId: string) => void;
  submitting: boolean;
  submitError: string;
}

const STEP_LABELS = ["Personal Information", "Identity Verification", "Review & Submit"];

function Progress({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-1.5 mb-5">
      {STEP_LABELS.map((label, i) => {
        const n = i + 1;
        const active = n === step;
        const done = n < step;
        return (
          <div key={label} className="flex-1">
            <div
              className={`h-1.5 rounded-full transition-colors ${
                active || done ? "bg-indigo-500" : "bg-gray-200"
              }`}
            />
            <p className={`text-[10px] mt-1 ${active ? "text-indigo-600 font-semibold" : "text-gray-400"}`}>
              {n}. {label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export default function KycWizard({
  token,
  supportWaNumber,
  formFields,
  validateStep1,
  review,
  onSubmit,
  submitting,
  submitError,
}: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [biometricSessionId, setBiometricSessionId] = useState<string | null>(null);
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [gateError, setGateError] = useState<string | null>(null);

  const handleContinue = () => {
    const err = validateStep1();
    if (err) {
      setStep1Error(err);
      return;
    }
    setStep1Error(null);
    setStep(2);
  };

  const handleSubmit = () => {
    if (!biometricSessionId) {
      setGateError("Complete biometric verification to continue");
      return;
    }
    setGateError(null);
    onSubmit(biometricSessionId);
  };

  return (
    <div>
      <Progress step={step} />

      {step === 1 && (
        <div className="space-y-4">
          {formFields}
          {step1Error && (
            <p className="text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-xl p-3 leading-relaxed">
              ⚠️ {step1Error}
            </p>
          )}
          <button
            type="button"
            onClick={handleContinue}
            className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-[16px] rounded-xl py-3.5 transition-colors mt-1"
          >
            Continue to verification
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <BiometricStep
            token={token}
            supportWaNumber={supportWaNumber}
            onComplete={(sid) => {
              setBiometricSessionId(sid);
              setStep(3);
            }}
            onFailed={() => {
              /* BiometricStep renders its own failure UI; stay on step 2 */
            }}
          />
          <button
            type="button"
            onClick={() => setStep(1)}
            className="w-full border border-gray-200 text-gray-600 rounded-xl py-3 text-[14px] font-medium hover:bg-gray-50 transition-colors"
          >
            ← Back
          </button>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          {review}
          {biometricSessionId && (
            <p className="text-[13px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
              ✓ Identity verification complete
            </p>
          )}
          {(gateError || submitError) && (
            <p className="text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-xl p-3 leading-relaxed">
              ⚠️ {gateError || submitError}
            </p>
          )}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full bg-indigo-500 hover:bg-indigo-600 disabled:bg-indigo-300 disabled:cursor-not-allowed text-white font-semibold text-[16px] rounded-xl py-3.5 transition-colors"
          >
            {submitting ? "Submitting…" : "Submit"}
          </button>
          <button
            type="button"
            onClick={() => setStep(2)}
            disabled={submitting}
            className="w-full border border-gray-200 text-gray-600 rounded-xl py-3 text-[14px] font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            ← Back
          </button>
        </div>
      )}
    </div>
  );
}
