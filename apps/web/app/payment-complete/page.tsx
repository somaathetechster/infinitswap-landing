import { Suspense } from "react";
import { Loading } from "../../components/flow/Flow";
import PaymentCompleteClient from "./client";

/**
 * apps/web/app/payment-complete/page.tsx
 * Server component wrapper — handles the Suspense boundary required by
 * useSearchParams() in Next.js App Router. No layout.tsx needed.
 *
 * force-dynamic: prevents Next.js from prerendering this page at build time.
 * useSearchParams() reads FLW redirect params at runtime — there are no
 * params at build time, which causes a prerender crash without this export.
 */
export const dynamic = "force-dynamic";

export const metadata = {
  title:  "Your payment",
  robots: "noindex, nofollow",
};

export default function PaymentCompletePage() {
  return (
    <Suspense fallback={<Loading />}>
      <PaymentCompleteClient />
    </Suspense>
  );
}
