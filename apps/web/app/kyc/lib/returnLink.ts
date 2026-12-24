/**
 * apps/web/app/kyc/lib/returnLink.ts
 *
 * Decides where a KYC completion screen sends the user back to.
 *
 * The portal is reached two ways: from WhatsApp (the default) and from the web
 * chat. When — and only when — the page URL carries `origin=web` (that exact
 * value), we return the user to the web chat. The destination is a hard-coded
 * constant below; it is NEVER built from the query string, so there is no
 * open-redirect surface. `origin` is used purely as an on/off switch. Any other
 * value (including a missing one) keeps the existing WhatsApp deeplink.
 */

/** Fixed web-chat return target. Hard-coded on purpose — do not derive from input. */
export const WEB_CHAT_RETURN_URL = "https://chat.infinitswap.ai/chat?kyc=done";

/** Layout classes shared by both buttons; only the colour differs. */
const BUTTON_BASE =
  "inline-block w-full text-white text-[15px] font-semibold rounded-xl py-3.5 text-center transition-colors";
/** Infinitswap blue — used for the web-chat return button. */
const BUTTON_BLUE = "bg-[#0827DC] hover:bg-[#061fb0]";
/** WhatsApp green — used for the WhatsApp return button. */
const BUTTON_GREEN = "bg-[#25D366] hover:bg-[#1fba58]";

export type ReturnTarget = { href: string; label: string; className: string };

/**
 * @param origin the raw `origin` query-string value (or null when absent)
 * @param waLink the WhatsApp deeplink to fall back to
 */
export function returnTarget(origin: string | null, waLink: string): ReturnTarget {
  return origin === "web"
    ? { href: WEB_CHAT_RETURN_URL, label: "Return to chat →", className: `${BUTTON_BASE} ${BUTTON_BLUE}` }
    : { href: waLink, label: "Return to WhatsApp →", className: `${BUTTON_BASE} ${BUTTON_GREEN}` };
}
