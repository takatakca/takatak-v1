import { createHmac, timingSafeEqual } from "node:crypto";

export const R2F_PRIVACY_ACTIONS = ["access", "rectification", "deletion", "consent_withdrawal"] as const;
export type R2FPrivacyAction = (typeof R2F_PRIVACY_ACTIONS)[number];
export type R2FPrivacyLanguage = "fr" | "en" | "es";

export const R2F_PRIVACY_MAX_CODES_PER_CLIENT_HOUR = 100;
export function canIssueR2FPrivacyCode(totalCodesInWindow: number): boolean {
  return Number.isSafeInteger(totalCodesInWindow) && totalCodesInWindow >= 0 && totalCodesInWindow < R2F_PRIVACY_MAX_CODES_PER_CLIENT_HOUR;
}

type RequestCodePayload = {
  operation: "request_code";
  requestId: string;
  email: string;
  language: R2FPrivacyLanguage;
};
type SubmitRequestPayload = {
  operation: "submit_request";
  requestId: string;
  email: string;
  challengeId: string;
  code: string;
  action: R2FPrivacyAction;
  language: R2FPrivacyLanguage;
  details: string | null;
};
export type R2FPrivacyPayload = RequestCodePayload | SubmitRequestPayload;

const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,24}$/i;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const REQUEST_ID_RE = /^[A-Za-z0-9._:-]{8,160}$/;

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}
function clean(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const result = value.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  return result && result.length <= max ? result : null;
}

export function validateR2FPrivacyPayload(raw: unknown):
  | { ok: true; value: R2FPrivacyPayload }
  | { ok: false; fieldErrors: Record<string, string> } {
  const input = record(raw);
  if (!input) return { ok: false, fieldErrors: { body: "invalid" } };
  const errors: Record<string, string> = {};
  const operation = input.operation;
  const requestId = clean(input.requestId, 160);
  const email = clean(input.email, 254)?.toLowerCase() ?? null;
  const language = input.language;
  if (operation !== "request_code" && operation !== "submit_request") errors.operation = "invalid";
  if (!requestId || !REQUEST_ID_RE.test(requestId)) errors.requestId = "invalid";
  if (!email || !EMAIL_RE.test(email)) errors.email = "invalid";
  if (language !== "fr" && language !== "en" && language !== "es") errors.language = "invalid";
  if (operation === "request_code") {
    if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };
    return { ok: true, value: { operation, requestId: requestId!, email: email!, language: language as R2FPrivacyLanguage } };
  }
  if (operation === "submit_request") {
    const challengeId = clean(input.challengeId, 36);
    const code = clean(input.code, 6);
    const action = input.action;
    const details = input.details == null || input.details === "" ? null : clean(input.details, 4000);
    if (!challengeId || !UUID_RE.test(challengeId)) errors.challengeId = "invalid";
    if (!code || !/^\d{6}$/.test(code)) errors.code = "invalid";
    if (!R2F_PRIVACY_ACTIONS.includes(action as R2FPrivacyAction)) errors.action = "invalid";
    if (input.details != null && input.details !== "" && !details) errors.details = "invalid";
    if (action === "rectification" && !details) errors.details = "required";
    if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };
    return { ok: true, value: {
      operation, requestId: requestId!, email: email!, challengeId: challengeId!, code: code!,
      action: action as R2FPrivacyAction, language: language as R2FPrivacyLanguage, details,
    } };
  }
  return { ok: false, fieldErrors: errors };
}

export function hashR2FPrivacyCode(secret: string, challengeId: string, code: string): string {
  return createHmac("sha256", secret).update(challengeId + "." + code, "utf8").digest("hex");
}

export function verifyR2FPrivacyCode(secret: string, challengeId: string, code: string, expectedHash: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(expectedHash)) return false;
  const expected = Buffer.from(expectedHash, "hex");
  const actual = Buffer.from(hashR2FPrivacyCode(secret, challengeId, code), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
