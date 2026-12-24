"use client";

/**
 * apps/web/app/payment-complete/client.tsx
 * Client component — reads FLW redirect params, counts down, opens WhatsApp.
 *
 * FLW appends on redirect:
 *   ?status=successful&tx_ref=uuid_timestamp&transaction_id=123456
 */

import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Flow, Paper, Slip } from "../../components/flow/Flow";

const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "447860028474";

export default function PaymentCompleteClient() {
  const params    = useSearchParams();
  const status    = params.get("status")         ?? "";
  const txRef     = params.get("tx_ref")         ?? "";

  const isSuccess = ["successful","completed","success"].includes(status.toLowerCase());
  const isFailed  = ["failed","cancelled","error"].includes(status.toLowerCase());

  const [countdown, setCountdown]   = useState(3);
  const [phase, setPhase]           = useState<"loading"|"redirecting"|"done">("loading");
  const [showButton, setShowButton] = useState(false);
  const redirected                  = useRef(false);

  const waLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    isSuccess
      ? `✅ Payment done! Ref: ${txRef}`
      : `Hi, I just attempted a payment. Ref: ${txRef}`
  )}`;

  // Countdown
  useEffect(() => {
    const t = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { clearInterval(t); setPhase("redirecting"); return 0; }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // Redirect
  useEffect(() => {
    if (phase !== "redirecting" || redirected.current) return;
    redirected.current = true;
    const t = setTimeout(() => {
      window.location.href = waLink;
      setTimeout(() => { setPhase("done"); setShowButton(true); }, 2000);
    }, 300);
    return () => clearTimeout(t);
  }, [phase, waLink]);

  const headline = isFailed ? "That payment didn’t go through"
    : isSuccess  ? "Payment received"
    : "Checking your payment";

  const subtext = isFailed
    ? "Go back to WhatsApp and try again."
    : isSuccess
    ? "It will be in your wallet shortly."
    : "We’ll message you on WhatsApp when it’s confirmed.";

  return (
    <Flow
      sky={isFailed ? "night" : isSuccess ? "morning" : "dusk"}
      from={isSuccess ? "dusk" : undefined}
      title={headline}
      sub={subtext}
      help="I need help with a payment."
    >
      <Paper>
        {txRef && <Slip rows={[["Reference", txRef]]} />}
        {phase !== "done" && (
          <p role="status">
            {phase === "loading" ? `Opening WhatsApp in ${countdown}` : "Opening WhatsApp"}
          </p>
        )}
        {(showButton || isFailed) && (
          <a href={waLink} className="btn">
            Back to WhatsApp
          </a>
        )}
      </Paper>
    </Flow>
  );
}
