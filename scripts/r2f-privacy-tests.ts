import assert from "node:assert/strict";
import {
  canIssueR2FPrivacyCode,
  hashR2FPrivacyCode,
  R2F_PRIVACY_MAX_CODES_PER_CLIENT_HOUR,
  validateR2FPrivacyPayload,
  verifyR2FPrivacyCode,
} from "../src/lib/integrations/r2f/privacy";

const email = "client@example.ca";
const requestCode = validateR2FPrivacyPayload({
  operation: "request_code",
  requestId: "r2f-privacy-code-0001",
  email,
  language: "es",
});
assert.equal(requestCode.ok, true, "Spanish verification requests are accepted");
assert.equal(validateR2FPrivacyPayload({
  operation: "request_code",
  requestId: "r2f-privacy-code-0002",
  email: "not-an-email",
  language: "fr",
}).ok, false, "invalid email is rejected");

const base = {
  operation: "submit_request",
  requestId: "r2f-privacy-submit-0001",
  email,
  challengeId: "11111111-1111-4111-8111-111111111111",
  code: "042913",
  language: "en",
};
for (const action of ["access", "rectification", "deletion", "consent_withdrawal"] as const) {
  const result = validateR2FPrivacyPayload({
    ...base,
    action,
    details: action === "rectification" ? "Correct the project address." : null,
  });
  assert.equal(result.ok, true, `${action} request validates`);
}
assert.equal(validateR2FPrivacyPayload({
  ...base, action: "rectification", details: null,
}).ok, false, "rectification requires details");
assert.equal(validateR2FPrivacyPayload({
  ...base, action: "access", code: "123",
}).ok, false, "verification code must contain six digits");

const secret = "r2f-privacy-test-secret-with-at-least-32-characters";
const challengeId = "11111111-1111-4111-8111-111111111111";
const hash = hashR2FPrivacyCode(secret, challengeId, "042913");
assert.equal(verifyR2FPrivacyCode(secret, challengeId, "042913", hash), true);
assert.equal(verifyR2FPrivacyCode(secret, challengeId, "042914", hash), false);
assert.equal(verifyR2FPrivacyCode(secret, challengeId, "042913", "not-a-hash"), false);

// Tenant-wide verification email cap and keyed-HMAC safeguards (ported from the former vitest file).
assert.equal(R2F_PRIVACY_MAX_CODES_PER_CLIENT_HOUR, 100);
assert.equal(canIssueR2FPrivacyCode(0), true);
assert.equal(canIssueR2FPrivacyCode(99), true);
assert.equal(canIssueR2FPrivacyCode(100), false);
assert.equal(canIssueR2FPrivacyCode(101), false);
assert.equal(canIssueR2FPrivacyCode(-1), false);
assert.equal(canIssueR2FPrivacyCode(Number.NaN), false);
{
  const secret = "a-secret-with-at-least-32-characters";
  const hash = hashR2FPrivacyCode(secret, "challenge-1", "012345");
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.equal(verifyR2FPrivacyCode(secret, "challenge-1", "012345", hash), true);
  assert.equal(verifyR2FPrivacyCode(secret, "challenge-2", "012345", hash), false);
  assert.equal(verifyR2FPrivacyCode(secret, "challenge-1", "999999", hash), false);
  assert.equal(verifyR2FPrivacyCode(secret, "challenge-1", "012345", "invalid"), false);
}

console.log("R2F privacy validation and OTP hashing tests passed.");
