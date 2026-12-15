// Phase 14 — Same-origin redirect target validation.
// Only relative paths that start with a single "/" are allowed. Rejects
// absolute URLs, protocol-relative ("//evil.com"), backslash variants
// ("/\\evil.com" — browsers normalize \\ to /), and control characters.

const FALLBACK = "/dashboard";

export function sanitizeNextPath(raw: string | null | undefined, fallback: string = FALLBACK): string {
  if (!raw) return fallback;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return fallback;
  }
  if (!decoded.startsWith("/")) return fallback;         // must be relative
  if (decoded.startsWith("//")) return fallback;          // protocol-relative
  if (decoded.includes("\\")) return fallback;            // backslash variants
  if (/[\u0000-\u001f]/.test(decoded)) return fallback;  // control chars
  if (decoded.includes("://")) return fallback;           // embedded scheme
  return decoded;
}

/** Link between sign-in and sign-up that keeps the (validated) destination. */
export function authSwitchHref(path: "/login" | "/register", rawNext: string | null | undefined): string {
  return switchHref(path, sanitizeNextPath(rawNext));
}

function switchHref(path: "/login" | "/register", next: string): string {
  return next === FALLBACK ? path : `${path}?next=${encodeURIComponent(next)}`;
}

export type AuthPageQuery = {
  next?: string | string[];
  redirect?: string | string[];
};

/**
 * The retired site passed redirect=/checkout/ through the Vercel alias.
 * Only translate that known destination. An explicit next always takes
 * precedence, including empty, invalid or repeated values (dashboard).
 */
export function authPageNavigation({ next, redirect }: AuthPageQuery) {
  const legacyCheckout = next === undefined && (redirect === "/checkout" || redirect === "/checkout/");
  const nextPath = legacyCheckout
    ? "/checkout"
    : sanitizeNextPath(typeof next === "string" ? next : undefined);
  return {
    nextPath,
    loginHref: switchHref("/login", nextPath),
    registerHref: switchHref("/register", nextPath),
  };
}
