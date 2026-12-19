/**
 * The TAKATAK Lab (Open WebUI). Its address comes from TAKATAK_LAB_URL and
 * defaults to the production host. Only an https origin (or HTTP loopback outside
 * production) is ever framed or linked; anything else falls back to the default.
 */
export const DEFAULT_LAB_ORIGIN = "https://lab.takatak.ca";

export function resolveLabOrigin(
  raw: string | undefined = process.env.TAKATAK_LAB_URL,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): string {
  const value = raw?.trim();
  if (!value) return DEFAULT_LAB_ORIGIN;
  try {
    const url = new URL(value);
    const loopback = ["localhost", "127.0.0.1"].includes(url.hostname);
    if (url.protocol === "https:" || (nodeEnv !== "production" && url.protocol === "http:" && loopback)) return url.origin;
  } catch {
    /* fall through */
  }
  return DEFAULT_LAB_ORIGIN;
}
