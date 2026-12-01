"use client";

/**
 * apps/web/app/kyc/components/KycWizard.tsx
 *
 * 4-step shell shared by both Tier-1 forms:
 *   1. Personal Information  (the form's existing fields — passed in)
 *   2. Upload ID Document    (country-aware type selector + file/camera upload)
 *   3. Identity Verification (BiometricStep)
 *   4. Review & Submit       (read-only summary + submit)
 *
 * The form keeps ALL its own state/validation/submit; this shell owns navigation,
 * the uploaded-document state, and the verified biometricSessionId. Back
 * navigation never clears a sessionId or a completed upload, and never re-runs
 * biometrics or re-uploads.
 */

import { useState } from "react";
import BiometricStep from "./BiometricStep";
import { uploadDocument } from "../lib/biometric";

// Country-aware ID document types. Values are the human labels (stored as the
// informational idDocumentType). Falls back to a generic set.
const DOC_TYPES_BY_COUNTRY: Record<string, string[]> = {
  NG: ["National ID (NIN card)", "Driver's Licence", "International Passport", "Voter's Card"],
  GH: ["Ghana Card (National ID)", "Driver's Licence", "Passport", "Voter's ID"],
  TZ: ["National ID (NIDA)", "Driver's Licence", "Passport", "Voter's ID"],
  ZA: ["South African ID Book", "Smart ID Card", "Driver's Licence", "Passport"],
  RW: ["National ID (Indangamuntu)", "Driver's Licence", "Passport"],
  UG: ["National ID (Endanga-Muntu)", "Driver's Licence", "Passport", "Voter's ID"],
  KE: ["National ID (Maisha Card / ID Card)", "Driver's Licence", "Passport"],
};
const DOC_TYPES_DEFAULT = ["National ID", "Driver's Licence", "Passport"];
const MAX_DOC_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "application/pdf"];

interface Props {
  token: string;
  countryCode: string;
  supportWaNumber: string;
  /** Step 1 content — the form's existing input fields. */
  formFields: React.ReactNode;
  /** Returns an error string if step 1 is incomplete/invalid, else null. */
  validateStep1: () => string | null;
  /** Step 4 read-only summary of what the user entered. */
  review: React.ReactNode;
  /** Perform the real submit with the verified biometric session id. */
  onSubmit: (biometricSessionId: string) => void;
  submitting: boolean;
  submitError: string;
}

const STEP_LABELS = ["Personal Information", "Upload ID Document", "Identity Verification", "Review & Submit"];

function Progress({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-1.5 mb-5">
      {STEP_LABELS.map((label, i) => {
        const n = i + 1;
        const active = n === step;
        const done = n < step;
        return (
          <div key={label} className="flex-1">
            <div className={`h-1.5 rounded-full transition-colors ${active || done ? "bg-indigo-500" : "bg-gray-200"}`} />
            <p className={`text-[10px] mt-1 ${active ? "text-indigo-600 font-semibold" : "text-gray-400"}`}>{n}. {label}</p>
          </div>
        );
      })}
    </div>
  );
}

export default function KycWizard({
  token, countryCode, supportWaNumber, formFields, validateStep1, review, onSubmit, submitting, submitError,
}: Props) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [biometricSessionId, setBiometricSessionId] = useState<string | null>(null);
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [gateError, setGateError] = useState<string | null>(null);

  // Step 2 (document) state.
  const docTypes = DOC_TYPES_BY_COUNTRY[countryCode] ?? DOC_TYPES_DEFAULT;
  const [docType, setDocType] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docPreview, setDocPreview] = useState("");
  const [docUploaded, setDocUploaded] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docUploading, setDocUploading] = useState(false);

  const handleContinue = () => {
    const err = validateStep1();
    if (err) { setStep1Error(err); return; }
    setStep1Error(null);
    setStep(2);
  };

  const pickFile = (f: File | null) => {
    if (!f) return;
    if (!ACCEPTED.includes(f.type)) { setDocError("Please select a JPG, PNG, or PDF file."); return; }
    if (f.size > MAX_DOC_BYTES) { setDocError("File too large. Maximum size is 5 MB."); return; }
    if (docPreview) URL.revokeObjectURL(docPreview);
    setDocFile(f);
    setDocPreview(f.type === "application/pdf" ? "" : URL.createObjectURL(f));
    setDocUploaded(false);
    setDocError(null);
  };

  const handleDocNext = async () => {
    if (!docType) { setDocError("Please select your document type."); return; }
    if (!docFile) { setDocError("Please upload a photo of your document."); return; }
    // If already uploaded (e.g. navigating forward again), skip re-upload.
    if (docUploaded) { setStep(3); return; }
    setDocUploading(true);
    setDocError(null);
    try {
      await uploadDocument(token, docFile, docType);
      setDocUploaded(true);
      setStep(3);
    } catch (e) {
      setDocError(e instanceof Error ? e.message : "Could not upload your document.");
    } finally {
      setDocUploading(false);
    }
  };

  const handleSubmit = () => {
    if (!biometricSessionId) { setGateError("Complete biometric verification to continue"); return; }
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
            <p className="text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-xl p-3 leading-relaxed">⚠️ {step1Error}</p>
          )}
          <button type="button" onClick={handleContinue}
            className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-[16px] rounded-xl py-3.5 transition-colors mt-1">
            Continue
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-[18px] font-semibold text-[#1a1a2e]">Upload ID Document 🪪</h2>
            <p className="text-[13px] text-gray-500 mt-1">A clear photo of a government-issued ID. JPG, PNG or PDF, max 5 MB.</p>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-gray-600 mb-1.5">Document Type</label>
            <select value={docType} onChange={(e) => { setDocType(e.target.value); setDocError(null); }}
              className="w-full px-3.5 py-3 border-[1.5px] border-gray-200 rounded-xl text-[15px] text-gray-900 outline-none focus:border-indigo-500 transition-colors bg-white">
              <option value="">Select document type</option>
              {docTypes.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-gray-600 mb-1.5">Document Photo</label>
            {docPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={docPreview} alt="Document preview" className="w-full max-h-56 object-contain rounded-xl border border-gray-200 bg-gray-50 mb-2" />
            ) : docFile ? (
              <p className="text-[13px] text-gray-600 bg-gray-50 border border-gray-200 rounded-xl p-3 mb-2">✅ {docFile.name}</p>
            ) : null}
            <label className="block w-full px-3.5 py-4 border-[1.5px] border-dashed border-gray-300 rounded-xl bg-gray-50 text-[14px] text-gray-500 hover:bg-gray-100 transition-colors text-center cursor-pointer">
              {docFile ? "Choose a different file" : "Tap to take a photo or upload"}
              {/* No `capture` attr: let the user pick camera OR photo library OR a
                  file. Forcing `capture="user"` opened the front camera only and
                  hid the gallery/file option (and PDFs can't be captured at all). */}
              <input type="file" className="hidden" accept="image/jpeg,image/png,application/pdf"
                onChange={(e) => pickFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>

          {docError && <p className="text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">⚠️ {docError}</p>}

          <button type="button" onClick={() => void handleDocNext()} disabled={docUploading}
            className="w-full bg-indigo-500 hover:bg-indigo-600 disabled:bg-indigo-300 text-white font-semibold text-[16px] rounded-xl py-3.5 transition-colors">
            {docUploading ? "Uploading…" : "Next"}
          </button>
          <button type="button" onClick={() => setStep(1)} disabled={docUploading}
            className="w-full border border-gray-200 text-gray-600 rounded-xl py-3 text-[14px] font-medium hover:bg-gray-50 transition-colors disabled:opacity-50">
            ← Back
          </button>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <BiometricStep
            token={token}
            supportWaNumber={supportWaNumber}
            onComplete={(sid) => { setBiometricSessionId(sid); setStep(4); }}
            onFailed={() => { /* BiometricStep renders its own failure UI */ }}
          />
          <button type="button" onClick={() => setStep(2)}
            className="w-full border border-gray-200 text-gray-600 rounded-xl py-3 text-[14px] font-medium hover:bg-gray-50 transition-colors">
            ← Back
          </button>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          {review}
          {biometricSessionId && (
            <p className="text-[13px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">✓ Identity verification complete</p>
          )}
          {(gateError || submitError) && (
            <p className="text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-xl p-3 leading-relaxed">⚠️ {gateError || submitError}</p>
          )}
          <button type="button" onClick={handleSubmit} disabled={submitting}
            className="w-full bg-indigo-500 hover:bg-indigo-600 disabled:bg-indigo-300 disabled:cursor-not-allowed text-white font-semibold text-[16px] rounded-xl py-3.5 transition-colors">
            {submitting ? "Submitting…" : "Submit"}
          </button>
          <button type="button" onClick={() => setStep(3)} disabled={submitting}
            className="w-full border border-gray-200 text-gray-600 rounded-xl py-3 text-[14px] font-medium hover:bg-gray-50 transition-colors disabled:opacity-50">
            ← Back
          </button>
        </div>
      )}
    </div>
  );
}
