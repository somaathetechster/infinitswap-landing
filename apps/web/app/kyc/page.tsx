"use client";

/**
 * apps/web/app/kyc/page.tsx
 *
 * ✅ ADDED [NIN]: NIN re-enabled for Nigeria Tier 1.
 * ✅ ADDED [DRIVERS-LICENSE-NG]: Driver's License re-added for Nigeria Tier 1.
 * ✅ ADDED [NIN-VALIDATION]: Client-side NIN validation (format only, no prefix rules).
 * ✅ ADDED [DRIVERS-LICENSE-VALIDATION]: Client-side DL validation.
 *
 * ✅ NEW [ID-MASKING]: The ID Number input in Tier1Form was a plain
 *    type="text" field, meaning BVN/NIN/etc. displayed in cleartext as the
 *    user typed — this is exactly what ended up visible in a beta tester's
 *    screenshot of this page that was then attached to a bug report. Field
 *    is now type="password" by default with a "Show"/"Hide" toggle so users
 *    can still verify what they typed before submitting, but the number
 *    isn't rendered in plaintext on-screen (or in a screenshot) by default.
 *
 * Number-based Tier 1 uses a two-step review shell and the original provider
 * verification submit. Uganda and Rwanda retain their image-based provider
 * verification form. Optional biometrics runs separately at /kyc/biometric.
 */

import { useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import KycWizard from "./components/KycWizard";
import { returnTarget } from "./lib/returnLink";
import { forwardableOrigin } from "./lib/origin";
import {
  Alert,
  backLabel,
  Field,
  FilePreview,
  Flow,
  IdOutline,
  Limits,
  Loading,
  Paper,
  Picks,
  plainLabel,
  Result,
  Safe,
  SecretField,
  Slip,
  ToWhatsApp,
} from "../../components/flow/Flow";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://infinitswap-api.onrender.com";
const WA_BUSINESS_NUMBER = "447860028474";

function validateIdClientSide(docType: string, idNumber: string): string | null {
  const clean = idNumber.trim().replace(/\s/g, "").toUpperCase();
  if (!clean) return "Please enter your ID number.";

  const isAllSameDigit = /^(\d)\1+$/.test(clean);

  switch (docType) {

    case "BVN": {
      if (!/^\d+$/.test(clean)) return "BVN must contain digits only.";
      if (clean.length !== 11)  return `BVN must be 11 digits. You entered ${clean.length}.`;
      if (isAllSameDigit)       return "BVN appears to be a placeholder number.";
      return null;
    }

    case "NIN": {
      if (!/^\d+$/.test(clean)) return "NIN must contain digits only.";
      if (clean.length !== 11)  return `NIN must be 11 digits. You entered ${clean.length} — check your NIN slip, NIMC card, or dial *346# to retrieve it.`;
      if (isAllSameDigit)       return "NIN appears to be a placeholder number.";
      return null;
    }

    case "Ghana Card":
    case "GHANA_CARD": {
      if (!/^GHA-?\d{9}-?\d$/i.test(clean))
        return "Ghana Card must be in the format GHA-XXXXXXXXX-Y (e.g. GHA-123456789-0).";
      return null;
    }

    case "SSNIT": {
      if (!/^[CP]\d{12}$/i.test(clean))
        return "SSNIT must start with C or P followed by 12 digits.";
      return null;
    }

    case "NIDA": {
      const n = clean.replace(/[-]/g, "");
      if (!/^\d+$/.test(n)) return "NIDA number must contain digits only (hyphens are optional).";
      if (n.length !== 20)  return `NIDA number must be 20 digits. You entered ${n.length}.`;
      return null;
    }

    case "DRIVERS_LICENSE_GH": {
  if (clean.length < 6) return "Please enter your full driver's license number.";
  return null;
}

case "VOTER_ID_GH": {
  if (clean.length < 6) return "Please enter your full voter ID number.";
  return null;
}

    case "SA National ID":
    case "SA_NATIONAL_ID": {
      if (!/^\d+$/.test(clean)) return "SA ID must contain digits only.";
      if (clean.length !== 13)  return `SA ID must be 13 digits. You entered ${clean.length}.`;
      const month = parseInt(clean.slice(2, 4), 10);
      const day   = parseInt(clean.slice(4, 6), 10);
      if (month < 1 || month > 12 || day < 1 || day > 31)
        return "SA ID contains an invalid date of birth. Please re-check your 13-digit ID number.";
      return null;
    }

    case "KENYA_NATIONAL_ID": {
      const n = clean.replace(/\s/g, "");
      if (!/^\d+$/.test(n)) return "Kenya National ID must contain digits only.";
      if (n.length < 7 || n.length > 9)
        return `Kenya National ID must be 7–9 digits. You entered ${n.length}.`;
      return null;
    }

    case "KENYA_PASSPORT": {
      if (clean.length < 6) return "Please enter your full passport number.";
      return null;
    }

    default:
      return null;
  }
}

const COUNTRY_CONFIG: Record<string, {
  label: string;
  tier1: Array<{ value: string; label: string; hint: string }>;
  tier2: string[];
}> = {
  NG: {
    label: "Nigeria",
    tier1: [
      {
        value: "BVN",
        label: "BVN (Bank Verification Number) ⭐ Recommended",
        hint:  "11 digits — find yours via your bank app or dial *565*0# on your registered number",
      },
      {
        value: "NIN",
        label: "NIN (National Identification Number)",
        hint:  "11 digits — found on your NIN slip, NIMC card, or dial *346# to retrieve it",
      },
    ],
    tier2: ["Utility Bill", "Bank Statement", "Lease Agreement"],
  },
    GH: {
  label: "Ghana",
  tier1: [
    { value: "SSNIT",          label: "SSNIT Number ⭐ Recommended", hint: "Starts with C or P followed by 12 digits (e.g. C987464748983)" },
    { value: "DRIVERS_LICENSE_GH", label: "Driver's License",        hint: "Your Ghana driver's license number" },
    { value: "VOTER_ID_GH",    label: "Voter's Card",                hint: "Your Ghana voter ID number" },
    { value: "Ghana Card",     label: "Ghana Card (NIA)",            hint: "Format: GHA-XXXXXXXXX-Y — processed manually, may take a few hours" },
  ],
  tier2: ["Utility Bill", "Bank Statement"],

  },
  TZ: {
    label: "Tanzania",
    tier1: [
      {
        value: "NIDA",
        label: "NIDA Number",
        hint:  "20 digits — format YYYYMMDD-NNNNN-NNNNN-NN. Also have your ID issue date ready.",
      },
    ],
    tier2: ["Utility Bill", "Bank Statement"],
  },
  ZA: {
    label: "South Africa",
    tier1: [
      { value: "SA National ID", label: "SA National ID", hint: "13 digits — your green ID book or smart ID card number" },
    ],
    tier2: ["Utility Bill", "Bank Statement", "Lease Agreement"],
  },
  KE: {
    label: "Kenya",
    tier1: [
      {
        value: "KENYA_NATIONAL_ID",
        label: "National ID ⭐ Recommended",
        hint: "7–9 digits — found on your national ID card",
      },
      {
        value: "KENYA_PASSPORT",
        label: "Passport",
        hint: "Alphanumeric — found on the photo page of your passport",
      },
    ],
    tier2: ["Utility Bill", "Bank Statement", "Lease Agreement"],
  },
  UG: {
    label: "Uganda",
    tier1: [],
    tier2: ["Utility Bill", "Bank Statement", "Lease Agreement"],
  },
  RW: {
    label: "Rwanda",
    tier1: [],
    tier2: ["Utility Bill", "Bank Statement", "Lease Agreement"],
  },
};

const TIER_LIMITS = {
  1: { daily: "2,000 USDT/day",  monthly: "5,000 USDT/month"  },
  2: { daily: "10,000 USDT/day", monthly: "50,000 USDT/month" },
};

async function collectDevicePayload(): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const FP     = await import("https://openfpcdn.io/fingerprintjs/v4" as any);
    const fp     = await FP.load();
    const result = await fp.get();
    return JSON.stringify({
      visitorId:   result.visitorId,
      timezone:    Intl.DateTimeFormat().resolvedOptions().timeZone,
      tzOffset:    -new Date().getTimezoneOffset(),
      language:    navigator.language,
      platform:    navigator.platform,
      screenRes:   `${screen.width}x${screen.height}`,
      touchPoints: navigator.maxTouchPoints,
      canvas:      result.components?.canvas?.value ?? null,
      audio:       result.components?.audio?.value ?? null,
    });
  } catch {
    return JSON.stringify({
      visitorId:   null,
      timezone:    Intl.DateTimeFormat().resolvedOptions().timeZone,
      tzOffset:    -new Date().getTimezoneOffset(),
      language:    navigator.language,
      platform:    navigator.platform,
      screenRes:   `${screen.width}x${screen.height}`,
      touchPoints: navigator.maxTouchPoints,
    });
  }
}

function SuccessScreen({ title, message, waLink }: { title: string; message: string; waLink: string }) {
  const origin = useSearchParams().get("origin");
  const ret = returnTarget(origin, waLink);
  return (
    <Result sky="morning" from="dusk" title={title}>
      <p>{message}</p>
      <ToWhatsApp href={ret.href} label={backLabel(origin)} />
    </Result>
  );
}

function UnderReviewScreen({ waLink }: { waLink: string }) {
  const origin = useSearchParams().get("origin");
  const ret = returnTarget(origin, waLink);
  return (
    <Result sky="dusk" title="We’re checking it now">
      <p>
        We have your details and our compliance team is looking at them. We’ll message you on WhatsApp when it’s done,
        usually within a few hours.
      </p>
      <ToWhatsApp href={ret.href} label={backLabel(origin)} />
    </Result>
  );
}

function ErrorScreen({ children }: { children: React.ReactNode }) {
  return (
    <Result sky="night" title="This link won’t open">
      <p>{children}</p>
      <ToWhatsApp href={`https://wa.me/${WA_BUSINESS_NUMBER}?text=kyc`} note={false} />
    </Result>
  );
}

function maskIdForReview(idNumber: string): string {
  const v = idNumber.trim();
  return v.length > 4 ? `${"•".repeat(Math.max(0, v.length - 4))}${v.slice(-4)}` : v;
}

function Tier1Form({ token, countryCode }: { token: string; countryCode: string }) {
  return countryCode === "UG" || countryCode === "RW"
    ? <DocumentTier1Form token={token} countryCode={countryCode} />
    : <NumericTier1Form token={token} countryCode={countryCode} />;
}

function NumericTier1Form({ token, countryCode }: { token: string; countryCode: string }) {
  const waLink  = `https://wa.me/${WA_BUSINESS_NUMBER}?text=${encodeURIComponent("I just completed my identity verification.")}`;
  const origin  = forwardableOrigin(useSearchParams().get("origin"));
  const config  = COUNTRY_CONFIG[countryCode] ?? COUNTRY_CONFIG["NG"]!;
  const idTypes = config.tier1;

  const [firstName,   setFirstName]   = useState("");
  const [lastName,    setLastName]    = useState("");
  const [docType,     setDocType]     = useState("");
  const [idNumber,    setIdNumber]    = useState("");
  const [issueDate,   setIssueDate]   = useState("");
  const [state,       setState]       = useState<"idle"|"submitting"|"success"|"error">("idle");
  const [error,       setError]       = useState("");
  const [underReview, setUnderReview] = useState(false);
  // ✅ NEW [ID-MASKING]
  const [showId,      setShowId]      = useState(false);

  // Step-1 validation (same conditions as the original submit button).
  const validateStep1 = (): string | null => {
    if (!firstName.trim() || !lastName.trim()) return "Please enter your first and last name.";
    if (!docType) return "Please select an ID type.";
    const clientError = validateIdClientSide(docType, idNumber);
    if (clientError) return clientError;
    if (docType === "NIDA" && countryCode === "TZ" && !issueDate.trim())
      return "Please enter your ID issue date.";
    return null;
  };

  // Provider verification remains on the original ID-number submission path.
  const submit = async () => {
    if (state === "submitting") return;
    setState("submitting");
    setError("");

    const devicePayload = await collectDevicePayload();
    const body = new URLSearchParams({
      token,
      firstName:  firstName.trim(),
      lastName:   lastName.trim(),
      docType,
      idNumber:   idNumber.trim(),
      issueDate:  issueDate.trim(),
      devicePayload,
    });
    if (origin) body.set("origin", origin);

    try {
      const res  = await fetch(`${API_BASE}/kyc/submit`, {
        method:  "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body:    body.toString(),
      });
      const data = await res.json();
      if (data.success) {
        if (data.underReview) setUnderReview(true);
        else setState("success");
      } else {
        setError(data.message || "Submission failed. Please check your details and try again.");
        setState("idle");
      }
    } catch {
      setError("Network error — please check your connection and try again.");
      setState("idle");
    }
  };

  if (underReview)         return <UnderReviewScreen waLink={waLink} />;
  if (state === "success") return <SuccessScreen title="You’re verified" message="Your Tier 1 limits are on now." waLink={waLink} />;

  const limits = TIER_LIMITS[1];

  const formFields = (
    <>
      <Limits {...limits} />

      <div className="two">
        <Field label="First name">
          <input type="text" required value={firstName} onChange={e => setFirstName(e.target.value)}
            placeholder="As on your ID" autoComplete="given-name" />
        </Field>
        <Field label="Last name">
          <input type="text" required value={lastName} onChange={e => setLastName(e.target.value)}
            placeholder="As on your ID" autoComplete="family-name" />
        </Field>
      </div>

      <Picks legend="Which ID will you use?" options={idTypes} value={docType}
        onPick={value => { setDocType(value); setIdNumber(""); setIssueDate(""); setError(""); }} />

      {/* [ID-MASKING]: hidden by default so the number never shows in a screenshot */}
      <SecretField label="ID number" shown={showId} onToggle={() => setShowId(v => !v)}>
        <input
          type={showId ? "text" : "password"}
          required
          value={idNumber}
          onChange={e => { setIdNumber(e.target.value); setError(""); }}
          placeholder="Type it here"
          autoComplete="off"
          spellCheck={false}
          inputMode={
            docType === "BVN" || docType === "NIN" || docType === "SSNIT" || docType === "KENYA_NATIONAL_ID"
              ? "numeric"
              : "text"
          }
          className="secret"
        />
      </SecretField>

      {docType === "NIDA" && countryCode === "TZ" && (
        <Field label="ID issue date" hint="The date on your NIDA card.">
          <input type="date" required value={issueDate}
            onChange={e => setIssueDate(e.target.value)}
            max={new Date().toISOString().split("T")[0]} />
        </Field>
      )}
    </>
  );

  const review = (
    <Slip rows={[
      ["Name", `${firstName.trim()} ${lastName.trim()}`],
      ["ID", plainLabel(idTypes.find(t => t.value === docType)?.label ?? docType)],
      ["ID number", maskIdForReview(idNumber)],
      ...(issueDate ? [["Issue date", issueDate] as [string, string]] : []),
    ]} />
  );

  return (
    <KycWizard
      place={config.label}
      formFields={formFields}
      validateStep1={validateStep1}
      review={review}
      onSubmit={() => void submit()}
      submitting={state === "submitting"}
      submitError={error}
    />
  );
}

const IMAGE_DOC_TYPES = [
  { value: "NATIONAL_ID", label: "National ID" },
  { value: "PASSPORT", label: "Passport" },
  { value: "DRIVERS_LICENSE", label: "Driver’s license" },
];

function DocumentTier1Form({ token, countryCode }: { token: string; countryCode: string }) {
  const waLink = `https://wa.me/${WA_BUSINESS_NUMBER}?text=${encodeURIComponent("I just completed my identity verification.")}`;
  const origin = forwardableOrigin(useSearchParams().get("origin"));
  const country = COUNTRY_CONFIG[countryCode] ?? COUNTRY_CONFIG.UG!;
  const fileRef = useRef<HTMLInputElement>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [docType, setDocType] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [state, setState] = useState<"idle" | "submitting" | "success">("idle");
  const [error, setError] = useState("");
  const [underReview, setUnderReview] = useState(false);

  const selectFile = (file: File | null) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError("Please select a JPG or PNG image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image too large. Maximum size is 5 MB.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError("");
  };

  const removeFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl("");
    if (fileRef.current) fileRef.current.value = "";
    setError("");
  };

  // Preserve the pre-Dec. 1 image-provider verification requirements.
  const validateForm = (): string | null => {
    if (!firstName.trim() || !lastName.trim()) return "Please enter your first and last name.";
    if (!docType) return "Please select a document type.";
    if (!selectedFile) return "Please upload a document image.";
    if (!['image/jpeg', 'image/png'].includes(selectedFile.type)) return "Please select a JPG or PNG image.";
    if (selectedFile.size > 5 * 1024 * 1024) return "Image too large. Maximum size is 5 MB.";
    return null;
  };

  const submit = async () => {
    if (state === "submitting") return;
    const validationError = validateForm();
    if (validationError) { setError(validationError); return; }

    setState("submitting");
    setError("");
    const formData = new FormData();
    formData.append("token", token);
    formData.append("firstName", firstName.trim());
    formData.append("lastName", lastName.trim());
    formData.append("docType", docType);
    formData.append("document", selectedFile!);
    if (origin) formData.append("origin", origin);

    try {
      const res = await fetch(`${API_BASE}/api/kyc/submit-document`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        if (data.underReview) setUnderReview(true);
        else setState("success");
      } else {
        setError(data.message || "Submission failed. Please check your details and try again.");
        setState("idle");
      }
    } catch {
      setError("Unable to submit your document. Your link may have expired or your connection may be unavailable. Please request a new link and try again.");
      setState("idle");
    }
  };

  if (underReview) return <UnderReviewScreen waLink={waLink} />;
  if (state === "success") return <SuccessScreen title="You’re verified" message="Your Tier 1 limits are on now." waLink={waLink} />;

  return (
    <Flow sky="morning" title="Let’s check it’s you" sub={`We need your name and a photo of your ID. This is for ${country.label}, Tier 1.`}>
      <Paper>
        <form onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <Limits {...TIER_LIMITS[1]} />

          <div className="two">
            <Field label="First name">
              <input id="kyc-first-name" type="text" required value={firstName} onChange={e => setFirstName(e.target.value)}
                placeholder="As on your ID" autoComplete="given-name" />
            </Field>
            <Field label="Last name">
              <input id="kyc-last-name" type="text" required value={lastName} onChange={e => setLastName(e.target.value)}
                placeholder="As on your ID" autoComplete="family-name" />
            </Field>
          </div>

          <Picks legend="Which ID will you use?" options={IMAGE_DOC_TYPES} value={docType}
            onPick={value => { setDocType(value); setError(""); }} />

          <div className="field">
            <label className={`drop${selectedFile ? " has" : ""}`}>
              {selectedFile && previewUrl ? <FilePreview file={selectedFile} alt="Your ID photo" /> : <IdOutline />}
              {selectedFile ? "Choose a different photo" : "Add a photo of your ID"}
              <input id="kyc-document-image" ref={fileRef} type="file" accept="image/jpeg,image/png" onChange={e => selectFile(e.target.files?.[0] ?? null)} />
            </label>
            {selectedFile && <button type="button" className="peek" onClick={removeFile}>Remove photo</button>}
            <p className="hint">All four corners showing, no glare. JPG or PNG, up to 5 MB.</p>
          </div>

          <Alert>{error}</Alert>
          <button type="submit" className="btn" disabled={state === "submitting"}>
            {state === "submitting" ? "Checking your ID…" : "Verify me"}
          </button>
          <Safe what="Your ID" />
        </form>
      </Paper>
    </Flow>
  );
}

function Tier2Form({ token, countryCode }: { token: string; countryCode: string }) {
  const waLink   = `https://wa.me/${WA_BUSINESS_NUMBER}?text=${encodeURIComponent("I just submitted my proof of address.")}`;
  const origin   = forwardableOrigin(useSearchParams().get("origin"));
  const config   = COUNTRY_CONFIG[countryCode] ?? COUNTRY_CONFIG["NG"]!;
  const docTypes = config.tier2;

  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city,         setCity]         = useState("");
  const [docType,      setDocType]      = useState("");
  const [document,     setDocument]     = useState<File | null>(null);
  const [state,        setState]        = useState<"idle"|"submitting"|"success">("idle");
  const [error,        setError]        = useState("");
  const [underReview,  setUnderReview]  = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "submitting") return;
    if (!document) { setError("Please upload your proof of address document."); return; }
    if (document.size > 5 * 1024 * 1024) { setError("File too large. Maximum size is 5MB."); return; }

    setState("submitting");
    setError("");

    const devicePayload = await collectDevicePayload();
    const formData = new FormData();
    formData.append("token",         token);
    formData.append("addressLine1",  addressLine1.trim());
    formData.append("addressLine2",  addressLine2.trim());
    formData.append("city",          city.trim());
    formData.append("docType",       docType);
    formData.append("document",      document);
    formData.append("devicePayload", devicePayload);
    if (origin) formData.append("origin", origin);

    try {
      const res  = await fetch(`${API_BASE}/kyc/submit-address`, { method: "POST", body: formData });
      const data = await res.json();
      if (data.success) {
        if (data.underReview) setUnderReview(true);
        else setState("success");
      } else {
        setError(data.message || "Submission failed. Please try again.");
        setState("idle");
      }
    } catch {
      setError("Network error — please check your connection and try again.");
      setState("idle");
    }
  };

  if (underReview)         return <UnderReviewScreen waLink={waLink} />;
  if (state === "success") return <SuccessScreen title="Address confirmed" message="Your Tier 2 limits are on now." waLink={waLink} />;

  const limits = TIER_LIMITS[2];

  return (
    <Flow sky="morning" title="Where do you live?" sub={`Add your address and one document that shows it. This is for ${config.label}, Tier 2.`}>
      <Paper>
        <form onSubmit={handleSubmit}>
          <Limits {...limits} />

          <Field label="Street address">
            <input type="text" required value={addressLine1} onChange={e => setAddressLine1(e.target.value)}
              placeholder="House number and street" autoComplete="address-line1" />
          </Field>
          <Field label="Apartment or area" optional>
            <input type="text" value={addressLine2} onChange={e => setAddressLine2(e.target.value)}
              autoComplete="address-line2" />
          </Field>
          <Field label="City and state">
            <input type="text" required value={city} onChange={e => setCity(e.target.value)}
              placeholder="Lagos, Lagos State" />
          </Field>

          <Field label="Document" hint="From the last 3 months, with your name and address on it.">
            <select required value={docType} onChange={e => setDocType(e.target.value)}>
              <option value="">Choose one</option>
              {docTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>

          <div className="field">
            <label className={`drop small${document ? " has" : ""}`}>
              {document ? <FilePreview file={document} alt="Your document" /> : null}
              {document ? "Choose a different file" : "Add the document"}
              <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png"
                onChange={e => setDocument(e.target.files?.[0] ?? null)} />
            </label>
            <p className="hint">PDF, JPG or PNG, up to 5 MB.</p>
          </div>

          <Alert>{error}</Alert>
          <button type="submit" className="btn" disabled={state === "submitting"}>
            {state === "submitting" ? "Sending…" : "Confirm my address"}
          </button>
          <Safe what="Your document" />
        </form>
      </Paper>
    </Flow>
  );
}

function KycPageInner() {
  const params      = useSearchParams();
  const token       = params.get("token") || "";
  const tier        = parseInt(params.get("tier") || "1", 10);
  const rawCountry = (params.get("country") || "").trim().toUpperCase();
  const normalizedCountry = rawCountry === "UGANDA" ? "UG" : rawCountry === "RWANDA" ? "RW" : rawCountry;
  const countryCode = (normalizedCountry && normalizedCountry !== "UNKNOWN" && COUNTRY_CONFIG[normalizedCountry])
    ? normalizedCountry
    : "NG";

  if (!token) {
    return <ErrorScreen>Part of the link is missing. Type <b>kyc</b> on WhatsApp and we’ll send you a new one.</ErrorScreen>;
  }
  if (![1, 2].includes(tier)) {
    return <ErrorScreen>Something is wrong with this link. Type <b>kyc</b> on WhatsApp and we’ll send you a new one.</ErrorScreen>;
  }

  return tier === 1
    ? <Tier1Form token={token} countryCode={countryCode} />
    : <Tier2Form token={token} countryCode={countryCode} />;
}

export default function KycPage() {
  return (
    <Suspense fallback={<Loading />}>
      <KycPageInner />
    </Suspense>
  );
}
