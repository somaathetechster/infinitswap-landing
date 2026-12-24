"use client";

/**
 * Two-step shell for number-based Tier 1 verification:
 *   1. Personal information and ID number (the form's fields)
 *   2. Review and submit
 *
 * ID-image upload and biometric capture are separate flows.
 */

import { useState } from "react";
import { Alert, Flow, Paper, Safe } from "../../../components/flow/Flow";

interface Props {
  place: string;
  formFields: React.ReactNode;
  validateStep1: () => string | null;
  review: React.ReactNode;
  onSubmit: () => void;
  submitting: boolean;
  submitError: string;
}

const STEP_LABELS = ["Your details", "Check and send"];

export default function KycWizard({ place, formFields, validateStep1, review, onSubmit, submitting, submitError }: Props) {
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
    <Flow
      sky={submitting ? "dusk" : step === 1 ? "morning" : "noon"}
      steps={STEP_LABELS}
      step={step - 1}
      title={step === 1 ? "Let’s check it’s you" : "Is this right?"}
      sub={step === 1 ? `We need your name and one ID number. This is for ${place}, Tier 1.` : "It has to match your ID exactly."}
    >
      <Paper>
        {step === 1 ? (
          <>
            {formFields}
            <Alert>{stepError}</Alert>
            <button type="button" className="btn" onClick={continueToReview}>
              Continue
            </button>
            <Safe what="Your ID number" />
          </>
        ) : (
          <>
            {review}
            <Alert>{submitError}</Alert>
            <div className="btns">
              <button type="button" className="btn" onClick={onSubmit} disabled={submitting}>
                {submitting ? "Checking…" : "Yes, verify me"}
              </button>
              <button type="button" className="btn second" onClick={() => setStep(1)} disabled={submitting}>
                Change something
              </button>
            </div>
          </>
        )}
      </Paper>
    </Flow>
  );
}
