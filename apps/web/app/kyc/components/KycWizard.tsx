"use client";

/**
 * Two-step shell for number-based Tier 1 verification:
 *   1. Personal information and ID number (the form's fields)
 *   2. Review and submit
 *
 * ID-image upload and biometric capture are separate flows.
 */

import { useState } from "react";

interface Props {
  formFields: React.ReactNode;
  validateStep1: () => string | null;
  review: React.ReactNode;
  onSubmit: () => void;
  submitting: boolean;
  submitError: string;
}

const STEP_LABELS = ["Personal Information", "Review & Submit"];

function Progress({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-2 mb-5">
      {STEP_LABELS.map((label, index) => {
        const number = index + 1;
        const active = number === step;
        const complete = number < step;
        return (
          <div key={label} className="flex-1">
            <div className={`h-1.5 rounded-full ${active || complete ? "bg-indigo-500" : "bg-gray-200"}`} />
            <p className={`text-[10px] mt-1 ${active ? "text-indigo-600 font-semibold" : "text-gray-400"}`}>
              {number}. {label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export default function KycWizard({ formFields, validateStep1, review, onSubmit, submitting, submitError }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [stepError, setStepError] = useState<string | null>(null);

  const continueToReview = () => {
    const error = validateStep1();
    if (error) {
      setStepError(error);
      return;
    }
    setStepError(null);
    setStep(2);
  };

  return (
    <div>
      <Progress step={step} />
      {step === 1 ? (
        <div className="space-y-4">
          {formFields}
          {stepError && <p className="text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">⚠️ {stepError}</p>}
          <button type="button" onClick={continueToReview}
            className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-[16px] rounded-xl py-3.5 transition-colors">
            Review details
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {review}
          {submitError && <p className="text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">⚠️ {submitError}</p>}
          <button type="button" onClick={onSubmit} disabled={submitting}
            className="w-full bg-indigo-500 hover:bg-indigo-600 disabled:bg-indigo-300 text-white font-semibold text-[16px] rounded-xl py-3.5 transition-colors">
            {submitting ? "Verifying…" : "Submit for Verification"}
          </button>
          <button type="button" onClick={() => setStep(1)} disabled={submitting}
            className="w-full border border-gray-200 text-gray-600 rounded-xl py-3 text-[14px] font-medium hover:bg-gray-50">
            ← Back
          </button>
        </div>
      )}
    </div>
  );
}
