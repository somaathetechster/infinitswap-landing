/**
 * apps/web/app/kyc/lib/origin.ts
 *
 * The KYC portal is opened from WhatsApp (the default) or from the web chat.
 * When it is opened from web chat the page URL carries `origin=web`, and the
 * API wants that fact forwarded on submit so it can route the user back to the
 * right place.
 *
 * We forward ONLY the exact value "web". Anything else — a different value, an
 * empty string, or a missing param — yields `undefined` and is not forwarded,
 * so an arbitrary query value can never ride along into an API call.
 */

/** The only value forwarded to the API; everything else → undefined (dropped). */
export function forwardableOrigin(origin: string | null | undefined): "web" | undefined {
  return origin === "web" ? "web" : undefined;
}
