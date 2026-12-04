// TAKATAK -> MIMT activation handoff (MIMT "Flow B").
//
// After a person has a TAKATAK account, TAKATAK's server tells MIMT who they
// are with a short-lived signed token. MIMT verifies it against the public key
// published by ./jwks and stores a one-time handoff the person redeems when
// they sign in to MIMT. The token grants nothing by itself.
//
// Pure and DB-free so the contract is testable. Disabled unless configured;
// no fallback key is ever generated.

import { createPrivateKey, createPublicKey, constants, randomUUID, sign, type KeyObject } from "node:crypto";

export const HANDOFF_AUDIENCE = "mimt";
export const HANDOFF_TTL_SECONDS = 60;

const KID = /^[A-Za-z0-9._:-]{1,128}$/;
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const PLAN_HINTS = ["free", "lock", "premium", "business", "business_pro"] as const;
export type MimtPlanHint = (typeof PLAN_HINTS)[number];

export interface MimtHandoffConfig {
  /** Must equal MIMT's TAKATAK_ISSUER exactly (the Supabase auth issuer URL). */
  issuer: string;
  kid: string;
  key: KeyObject;
  /** MIMT API origin, e.g. https://api.mimt.ca */
  apiOrigin: string;
}

function httpsUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return null;
    return url;
  } catch {
    return null;
  }
}

export function readMimtHandoffConfig(env: Record<string, string | undefined> = process.env): MimtHandoffConfig | null {
  if (env.TAKATAK_MIMT_HANDOFF_ENABLED !== "1") return null;
  const issuer = httpsUrl(env.TAKATAK_MIMT_ISSUER ?? "");
  const api = httpsUrl(env.MIMT_API_URL ?? "");
  const kid = env.TAKATAK_MIMT_HANDOFF_KID ?? "";
  const pem = env.TAKATAK_MIMT_HANDOFF_KEY_PEM ?? "";
  if (!issuer || !api || !KID.test(kid) || !pem) return null;
  try {
    const key = createPrivateKey(pem);
    if (key.asymmetricKeyType !== "rsa" || (key.asymmetricKeyDetails?.modulusLength ?? 0) < 2048) return null;
    return { issuer: issuer.href.replace(/\/$/, ""), kid, key, apiOrigin: api.origin };
  } catch {
    return null;
  }
}

/** Public half only; an explicit allowlist keeps private parameters out. */
export function mimtHandoffJwk(config: MimtHandoffConfig): Record<string, string | undefined> {
  const jwk = createPublicKey(config.key).export({ format: "jwk" });
  return { kty: "RSA", kid: config.kid, use: "sig", alg: "RS256", n: jwk.n, e: jwk.e };
}

const enc = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

export function signMimtHandoffToken(config: MimtHandoffConfig, globalUserId: string, nowMs: number = Date.now()): string {
  if (!ID.test(globalUserId) || !Number.isSafeInteger(nowMs) || nowMs <= 0) throw new Error("MIMT handoff denied");
  const iat = Math.floor(nowMs / 1000);
  const claims = { iss: config.issuer, aud: HANDOFF_AUDIENCE, sub: globalUserId, iat, exp: iat + HANDOFF_TTL_SECONDS, jti: randomUUID() };
  const content = `${enc({ typ: "JWT", alg: "RS256", kid: config.kid })}.${enc(claims)}`;
  const signature = sign("RSA-SHA256", Buffer.from(content), { key: config.key, padding: constants.RSA_PKCS1_PADDING }).toString("base64url");
  return `${content}.${signature}`;
}

export interface ActivationInput {
  globalUserId: string;
  workspaceId: string;
  businessId?: string | null;
  planHint?: MimtPlanHint | null;
  locale?: "fr-CA" | "en-CA";
}

export type ActivationResult =
  | { ok: true; handoffId: string; expiresAt: string }
  | { ok: false; reason: "invalid_input" | "rejected" | "unreachable" };

/** Announces an activation to MIMT. Never throws; never logs the token. */
export async function announceMimtActivation(
  config: MimtHandoffConfig,
  input: ActivationInput,
  fetchImpl: typeof fetch = fetch,
  nowMs: number = Date.now(),
): Promise<ActivationResult> {
  if (!ID.test(input.globalUserId) || !ID.test(input.workspaceId) || (input.businessId && !ID.test(input.businessId))) {
    return { ok: false, reason: "invalid_input" };
  }
  if (input.planHint && !PLAN_HINTS.includes(input.planHint)) return { ok: false, reason: "invalid_input" };
  const token = signMimtHandoffToken(config, input.globalUserId, nowMs);
  try {
    const response = await fetchImpl(`${config.apiOrigin}/v1/handoff/activations`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({
        global_user_id: input.globalUserId,
        workspace_id: input.workspaceId,
        ...(input.businessId ? { business_id: input.businessId } : {}),
        ...(input.planHint ? { plan_hint: input.planHint } : {}),
        locale: input.locale ?? "fr-CA",
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return { ok: false, reason: "rejected" };
    const body = (await response.json()) as { handoff_id?: unknown; expires_at?: unknown };
    if (typeof body.handoff_id !== "string" || typeof body.expires_at !== "string") return { ok: false, reason: "rejected" };
    return { ok: true, handoffId: body.handoff_id, expiresAt: body.expires_at };
  } catch {
    return { ok: false, reason: "unreachable" };
  }
}
