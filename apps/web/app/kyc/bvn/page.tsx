"use client";

/**
 * apps/web/app/kyc/bvn/page.tsx
 *
 * BVN/NIN enrichment form for existing Nigerian users who already completed
 * Tier 1 KYC with a Driver's License or Voter's Card. Those documents don't
 * carry enough identity data for our provider to issue a dedicated virtual
 * account, so this page collects a BVN or NIN and, on success, returns the
 * permanent NGN account number the user can fund their wallet from. Links opened
 * from web chat (origin=web) return there; all others return to WhatsApp.
 *
 * The look comes from components/flow, shared with kyc/page.tsx.
 */

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { returnTarget } from "../lib/returnLink";
import { forwardableOrigin } from "../lib/origin";
import { Alert, backLabel, Flow, Loading, Paper, Picks, Result, Safe, SecretField, Slip, ToWhatsApp } from "../../../components/flow/Flow";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://infinitswap-api.onrender.com";
const WA_BUSINESS_NUMBER = "447860028474";

const ID_TYPES: Array<{ value: string; label: string; hint: string }> = [
  {
    value: "BVN",
    label: "BVN (Bank Verification Number) ⭐ Recommended",
    hint:  "11 digits — find yours via your bank app or dial *565*0#",
  },
  {
    value: "NIN",
    label: "NIN (National Identification Number)",
    hint:  "11 digits — dial *346# to retrieve it",
  },
];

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

    default:
      return null;
  }
}

type AccountDetails = {
  accountNumber: string;
  bankName:      string;
  accountName:   string;
};

function AccountReadyScreen({ account, waLink }: { account: AccountDetails; waLink: string }) {
  const origin = useSearchParams().get("origin");
  const ret = returnTarget(origin, waLink);
  return (
    <Result sky="morning" from="dusk" title="Your account is ready" help="I need help with my account number.">
      <div>
        <p>Account number</p>
        <p className="bignum">{account.accountNumber}</p>
      </div>
      <Slip rows={[["Bank", account.bankName], ["Name", account.accountName]]} />
      <p>Send naira here from any Nigerian bank and it goes into your Infinitswap wallet.</p>
      <ToWhatsApp href={ret.href} label={backLabel(origin)} />
    </Result>
  );
}

function BvnForm({ token }: { token: string }) {
  const waLink = `https://wa.me/${WA_BUSINESS_NUMBER}?text=${encodeURIComponent("I just linked my BVN/NIN.")}`;
  const origin = forwardableOrigin(useSearchParams().get("origin"));

  const [docType,  setDocType]  = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [state,    setState]    = useState<"idle"|"submitting">("idle");
  const [error,    setError]    = useState("");
  const [showId,   setShowId]   = useState(false);
  const [account,  setAccount]  = useState<AccountDetails | null>(null);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "submitting") return;
    if (!docType) { setError("Please select an ID type."); return; }

    const clientError = validateIdClientSide(docType, idNumber);
    if (clientError) { setError(clientError); return; }

    setState("submitting");
    setError("");

    const body = new URLSearchParams({
      token,
      docType,
      idNumber: idNumber.trim(),
    });
    if (origin) body.set("origin", origin);

    try {
      const res  = await fetch(`${API_BASE}/kyc/submit-bvn`, {
        method:  "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body:    body.toString(),
      });
      const data = await res.json();
      if (data.success) {
        setAccount({
          accountNumber: data.accountNumber,
          bankName:      data.bankName,
          accountName:   data.accountName,
        });
      } else {
        setError(data.message || "We couldn't verify that number. Please check it and try again.");
        setState("idle");
      }
    } catch {
      setError("Network error — please check your connection and try again.");
      setState("idle");
    }
  };

  if (account) return <AccountReadyScreen account={account} waLink={waLink} />;

  return (
    <Flow
      sky={state === "submitting" ? "dusk" : "morning"}
      title="Get your own account number"
      sub="Link your BVN or NIN and you get a naira account that’s always yours. Money sent to it goes into your wallet."
      help="I need help with my account number."
    >
      <Paper>
        <form onSubmit={handleSubmit}>
          <Picks legend="Which one will you use?" options={ID_TYPES} value={docType}
            onPick={value => { setDocType(value); setIdNumber(""); setError(""); }} />

          <SecretField label={docType ? `${docType} number` : "Number"} shown={showId} onToggle={() => setShowId(v => !v)}>
            <input
              type={showId ? "text" : "password"}
              required
              value={idNumber}
              onChange={e => { setIdNumber(e.target.value); setError(""); }}
              placeholder="11 digits"
              autoComplete="off"
              spellCheck={false}
              inputMode="numeric"
              className="secret"
            />
          </SecretField>

          <Alert>{error}</Alert>
          <button type="submit" className="btn" disabled={state === "submitting"}>
            {state === "submitting" ? "Making your account…" : "Get my account number"}
          </button>
          <Safe what="Your number" />
        </form>
      </Paper>
    </Flow>
  );
}

function BvnPageInner() {
  const params = useSearchParams();
  const token  = params.get("token") || "";

  if (!token) {
    return (
      <Result sky="night" title="This link won’t open" help="account number">
        <p>Part of the link is missing. Type <b>account number</b> on WhatsApp and we’ll send you a new one.</p>
        <ToWhatsApp href={`https://wa.me/${WA_BUSINESS_NUMBER}?text=${encodeURIComponent("account number")}`} note={false} />
      </Result>
    );
  }

  return <BvnForm token={token} />;
}

export default function BvnPage() {
  return (
    <Suspense fallback={<Loading />}>
      <BvnPageInner />
    </Suspense>
  );
}
