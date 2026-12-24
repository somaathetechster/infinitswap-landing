"use client";

/**
 * apps/web/app/account-recovery/page.tsx
 *
 * Public account recovery request form.
 *
 * Two entry points:
 *  1. FAQ / "Lost access to WhatsApp?" link on the marketing site — no
 *     query params, user fills in everything manually.
 *  2. A deep link sent by the WhatsApp bot from the *new* number, e.g.
 *     /account-recovery?token=...&newNumber=234801234567&country=NG
 *     which prefills the new number and country so the user only has to
 *     confirm their old number and identity.
 *
 * This intentionally mirrors app/kyc/page.tsx (same components/flow look, same
 * COUNTRY_CONFIG-driven ID type + validateIdClientSide) so identity
 * verification behaves identically everywhere in the product, and reuses
 * the same masked-input pattern for sensitive ID numbers.
 */

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Alert, Field, FilePreview, Flow, Loading, Paper, Picks, Result, Safe, SecretField, Slip, ToWhatsApp } from "../../components/flow/Flow";
import { COUNTRY_CONFIG, recoveryIdTypes, validateIdClientSide } from "../../lib/identity-verification";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://infinitswap-api.onrender.com";
const WA_BUSINESS_NUMBER = "447860028474";

const REASONS = [
  { value: "LOST_SIM", label: "Lost SIM" },
  { value: "CHANGED_NUMBER", label: "Changed Phone Number" },
  { value: "STOLEN_PHONE", label: "Stolen Phone" },
  { value: "DAMAGED_PHONE", label: "Damaged Phone" },
  { value: "WHATSAPP_LOST", label: "WhatsApp Account Lost" },
  { value: "OTHER", label: "Other" },
];

const HELP = "I need help recovering my account.";

function SuccessScreen({ reference, waLink }: { reference: string; waLink: string }) {
  return (
    <Result sky="dusk" title="We’ve got your request" help={HELP}>
      <Slip rows={[["Reference", reference]]} />
      <p>A person on our team will check it, and contact you if we need anything else.</p>
      <p>
        When it’s approved, message us from your <b>new</b> number and your account will be there. Keep the reference
        until then.
      </p>
      <ToWhatsApp href={waLink} note={false} />
    </Result>
  );
}

function FileDrop({
  label,
  hint,
  required,
  file,
  onChange,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  file: File | null;
  onChange: (f: File | null) => void;
}) {
  return (
    <Field label={label} hint={hint} optional={!required}>
      <span className={`drop small${file ? " has" : ""}`}>
        {file ? <FilePreview file={file} alt={label} /> : null}
        {file ? "Choose a different file" : "Add a file"}
        <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
      </span>
    </Field>
  );
}

function RecoveryForm({
  token,
  prefillNewNumber,
  prefillCountry,
}: {
  token: string;
  prefillNewNumber: string;
  prefillCountry: string;
}) {
  const waLink = `https://wa.me/${WA_BUSINESS_NUMBER}?text=${encodeURIComponent(
    "I just submitted an account recovery request."
  )}`;

  const [fullName, setFullName] = useState("");
  const [oldNumber, setOldNumber] = useState("");
  const [newNumber, setNewNumber] = useState(prefillNewNumber);
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState(prefillCountry || "NG");
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");

  const [docType, setDocType] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [showId, setShowId] = useState(false);

  const [govIdFile, setGovIdFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [extraFile, setExtraFile] = useState<File | null>(null);

  const [confirmed, setConfirmed] = useState(false);
  const [state, setState] = useState<"idle" | "submitting" | "success">("idle");
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  const idTypes = recoveryIdTypes(countryCode);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "submitting") return;

    if (!oldNumber.trim()) return setError("Please enter the WhatsApp number your account is currently linked to.");
    if (!newNumber.trim()) return setError("Please enter the new WhatsApp number you want to use.");
    if (oldNumber.trim() === newNumber.trim())
      return setError("Old and new numbers can't be the same. If you still have access to this number, no recovery is needed.");
    if (!docType) return setError("Please select an ID type.");

    const clientError = validateIdClientSide(docType, idNumber, countryCode);
    if (clientError) return setError(clientError);
    if (!govIdFile) return setError("Please upload a photo or scan of your government ID.");
    if (!confirmed) return setError("Please confirm that the information provided is accurate.");

    setState("submitting");
    setError("");

    const formData = new FormData();
    formData.append("token", token);
    formData.append("fullName", fullName.trim());
    formData.append("oldWhatsapp", oldNumber.trim());
    formData.append("newWhatsapp", newNumber.trim());
    formData.append("email", email.trim());
    formData.append("country", countryCode);
    formData.append("reason", reason);
    formData.append("description", description.trim());
    formData.append("docType", docType);
    formData.append("idNumber", idNumber.trim());
    formData.append("governmentId", govIdFile);
    if (selfieFile) formData.append("selfie", selfieFile);
    if (extraFile) formData.append("extraDocument", extraFile);

    try {
      const res = await fetch(`${API_BASE}/recovery/submit`, { method: "POST", body: formData });
      const data = await res.json();
      if (data.success) {
        setReference(data.referenceNumber);
        setState("success");
      } else {
        setError(data.message || "Submission failed. Please check your details and try again.");
        setState("idle");
      }
    } catch {
      setError("Network error — please check your connection and try again.");
      setState("idle");
    }
  };

  if (state === "success") return <SuccessScreen reference={reference} waLink={waLink} />;

  return (
    <Flow
      sky="morning"
      title="New number, same account"
      sub="Lost your phone or your WhatsApp? Your balance and history stay as they are. We check it’s you, then move your account to your new number."
      help={HELP}
    >
      <Paper>
        <form onSubmit={handleSubmit}>
          <h2>Your numbers</h2>
          <Field label="Old WhatsApp number" hint="The one your account uses now.">
            <input type="tel" required value={oldNumber} onChange={(e) => setOldNumber(e.target.value)} placeholder="+234 801 234 5678" />
          </Field>
          <Field label="New WhatsApp number" hint="The one you want to use from now on.">
            <input type="tel" required value={newNumber} onChange={(e) => setNewNumber(e.target.value)} placeholder="+234 809 876 5432" />
          </Field>

          <h2>What happened</h2>
          <div className="two">
            <Field label="Country">
              <select
                required
                value={countryCode}
                onChange={(e) => {
                  setCountryCode(e.target.value);
                  setDocType("");
                  setIdNumber("");
                }}
              >
                {(Object.entries(COUNTRY_CONFIG) as [string, { label: string }][]).map(([code, c]) => (
                  <option key={code} value={code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Reason">
              <select required value={reason} onChange={(e) => setReason(e.target.value)}>
                <option value="">Choose one</option>
                {REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Tell us in your own words">
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="My phone was stolen on 3 August and I have a new SIM now."
            />
          </Field>

          <h2>Show us it’s you</h2>
          <Field label="Full legal name">
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="As on your ID" autoComplete="name" />
          </Field>
          <Field label="Email" optional hint="So we can reach you if WhatsApp doesn’t work.">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
          </Field>
          <Picks
            legend="Which ID will you use?"
            options={idTypes}
            value={docType}
            onPick={(value) => {
              setDocType(value);
              setIdNumber("");
              setError("");
            }}
          />
          <SecretField label="ID number" hint="Use the same ID your account was verified with." shown={showId} onToggle={() => setShowId((v) => !v)}>
            <input
              type={showId ? "text" : "password"}
              required
              value={idNumber}
              onChange={(e) => {
                setIdNumber(e.target.value);
                setError("");
              }}
              placeholder="Type it here"
              autoComplete="off"
              spellCheck={false}
              inputMode={docType === "BVN" || docType === "NIN" || docType === "SSNIT" || docType === "KENYA_NATIONAL_ID" ? "numeric" : "text"}
              className="secret"
            />
          </SecretField>
          <FileDrop label="Photo of your ID" hint="Passport, national ID or driver’s license." required file={govIdFile} onChange={setGovIdFile} />
          <FileDrop label="Selfie" hint="A clear photo of your face." file={selfieFile} onChange={setSelfieFile} />
          <FileDrop label="Anything else that helps" hint="A police report, for example." file={extraFile} onChange={setExtraFile} />

          <label className="tick">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            <span>Everything I’ve written here is true.</span>
          </label>

          <Alert>{error}</Alert>
          <button type="submit" className="btn" disabled={state === "submitting"}>
            {state === "submitting" ? "Sending…" : "Send my request"}
          </button>
          <p className="safe">A person checks every request. Nothing moves until they approve it.</p>
          <Safe what="Everything here" />
        </form>
      </Paper>
    </Flow>
  );
}

function AccountRecoveryInner() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const newNumber = params.get("newNumber") || "";
  const country = (params.get("country") || "NG").toUpperCase();

  return <RecoveryForm token={token} prefillNewNumber={newNumber} prefillCountry={country} />;
}

export default function AccountRecoveryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AccountRecoveryInner />
    </Suspense>
  );
}
