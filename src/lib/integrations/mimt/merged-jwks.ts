import type { MimtHandoffConfig } from "./handoff";
import { mimtHandoffJwk } from "./handoff";

export type PublicMimtJwk =
  | { kty: "RSA"; kid: string; use: "sig"; alg: "RS256"; n: string; e: string }
  | { kty: "EC"; kid: string; use: "sig"; alg: "ES256"; crv: "P-256"; x: string; y: string }
  | { kty: "OKP"; kid: string; use: "sig"; alg: "EdDSA"; crv: "Ed25519"; x: string };

export interface MergedMimtJwks {
  keys: PublicMimtJwk[];
}

const KID = /^[A-Za-z0-9._:-]{1,128}$/;
const B64URL = /^[A-Za-z0-9_-]+$/;
const CACHE_TTL_MS = 5 * 60_000;

let cached: { key: string; expiresAt: number; value: MergedMimtJwks } | null = null;

function fail(): never {
  throw new Error("MIMT merged JWKS unavailable");
}

function publicJwk(raw: unknown): PublicMimtJwk {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail();
  const value = raw as Record<string, unknown>;
  const kid = value.kid;
  const kty = value.kty;
  const use = value.use;
  if (typeof kid !== "string" || !KID.test(kid) || (use !== undefined && use !== "sig")) return fail();

  if (kty === "RSA") {
    const alg = value.alg ?? "RS256";
    if (alg !== "RS256" || typeof value.n !== "string" || !B64URL.test(value.n) ||
        typeof value.e !== "string" || !B64URL.test(value.e)) return fail();
    return { kty: "RSA", kid, use: "sig", alg: "RS256", n: value.n, e: value.e };
  }
  if (kty === "EC") {
    const alg = value.alg ?? "ES256";
    if (alg !== "ES256" || value.crv !== "P-256" ||
        typeof value.x !== "string" || !B64URL.test(value.x) ||
        typeof value.y !== "string" || !B64URL.test(value.y)) return fail();
    return { kty: "EC", kid, use: "sig", alg: "ES256", crv: "P-256", x: value.x, y: value.y };
  }
  if (kty === "OKP") {
    const alg = value.alg ?? "EdDSA";
    if (alg !== "EdDSA" || value.crv !== "Ed25519" ||
        typeof value.x !== "string" || !B64URL.test(value.x)) return fail();
    return { kty: "OKP", kid, use: "sig", alg: "EdDSA", crv: "Ed25519", x: value.x };
  }
  return fail();
}

/**
 * Build the deliberate Auth + MIMT handoff JWKS consumed by MIMT.
 * Discovery and JWKS endpoints must stay on the exact HTTPS issuer origin.
 * Only public JWK parameters are copied; private fields are never returned.
 */
export async function getMergedMimtJwks(
  config: MimtHandoffConfig,
  fetchImpl: typeof fetch = fetch,
  nowMs: number = Date.now(),
): Promise<MergedMimtJwks> {
  let issuer: URL;
  try {
    issuer = new URL(config.issuer);
  } catch {
    return fail();
  }
  if (issuer.protocol !== "https:" || issuer.username || issuer.password || issuer.search || issuer.hash) return fail();

  const handoffRaw = mimtHandoffJwk(config);
  if (typeof handoffRaw.n !== "string" || typeof handoffRaw.e !== "string") return fail();
  const handoffKey: PublicMimtJwk = {
    kty: "RSA",
    kid: config.kid,
    use: "sig",
    alg: "RS256",
    n: handoffRaw.n,
    e: handoffRaw.e,
  };
  const cacheKey = [config.issuer, handoffKey.kid, handoffKey.n, handoffKey.e].join("|");
  if (cached && cached.key === cacheKey && cached.expiresAt > nowMs) {
    return { keys: [...cached.value.keys] };
  }

  const discoveryUrl = new URL(`${config.issuer}/.well-known/openid-configuration`);
  let discoveryResponse: Response;
  try {
    discoveryResponse = await fetchImpl(discoveryUrl, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(5_000),
      redirect: "error",
      cache: "no-store",
    });
  } catch {
    return fail();
  }
  if (!discoveryResponse.ok) return fail();

  let discovery: Record<string, unknown>;
  try {
    const raw = await discoveryResponse.json();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail();
    discovery = raw as Record<string, unknown>;
  } catch {
    return fail();
  }
  if (discovery.issuer !== config.issuer || typeof discovery.jwks_uri !== "string") return fail();

  let jwksUrl: URL;
  try {
    jwksUrl = new URL(discovery.jwks_uri);
  } catch {
    return fail();
  }
  if (jwksUrl.protocol !== "https:" || jwksUrl.origin !== issuer.origin ||
      jwksUrl.username || jwksUrl.password || jwksUrl.search || jwksUrl.hash) return fail();

  let jwksResponse: Response;
  try {
    jwksResponse = await fetchImpl(jwksUrl, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(5_000),
      redirect: "manual",
      cache: "no-store",
    });
  } catch {
    return fail();
  }
  if (!jwksResponse.ok) return fail();

  let rawJwks: Record<string, unknown>;
  try {
    const raw = await jwksResponse.json();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail();
    rawJwks = raw as Record<string, unknown>;
  } catch {
    return fail();
  }
  if (!Array.isArray(rawJwks.keys) || rawJwks.keys.length === 0) return fail();

  const authKeys = rawJwks.keys.map(publicJwk);
  const ids = new Set<string>();
  for (const key of authKeys) {
    if (ids.has(key.kid)) return fail();
    ids.add(key.kid);
  }
  if (ids.has(handoffKey.kid)) return fail();

  const value: MergedMimtJwks = { keys: [...authKeys, handoffKey] };
  cached = { key: cacheKey, expiresAt: nowMs + CACHE_TTL_MS, value };
  return { keys: [...value.keys] };
}
