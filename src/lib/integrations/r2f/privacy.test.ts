import { describe, expect, it } from "vitest";
import {
  canIssueR2FPrivacyCode,
  hashR2FPrivacyCode,
  verifyR2FPrivacyCode,
  R2F_PRIVACY_MAX_CODES_PER_CLIENT_HOUR,
} from "./privacy";

describe("R2F privacy verification safeguards", () => {
  it("caps verification email issuance across a tenant", () => {
    expect(R2F_PRIVACY_MAX_CODES_PER_CLIENT_HOUR).toBe(100);
    expect(canIssueR2FPrivacyCode(0)).toBe(true);
    expect(canIssueR2FPrivacyCode(99)).toBe(true);
    expect(canIssueR2FPrivacyCode(100)).toBe(false);
    expect(canIssueR2FPrivacyCode(101)).toBe(false);
    expect(canIssueR2FPrivacyCode(-1)).toBe(false);
    expect(canIssueR2FPrivacyCode(Number.NaN)).toBe(false);
  });

  it("stores only a keyed HMAC and verifies the correct challenge/code pair", () => {
    const hash = hashR2FPrivacyCode("a-secret-with-at-least-32-characters", "challenge-1", "012345");
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(verifyR2FPrivacyCode("a-secret-with-at-least-32-characters", "challenge-1", "012345", hash)).toBe(true);
    expect(verifyR2FPrivacyCode("a-secret-with-at-least-32-characters", "challenge-2", "012345", hash)).toBe(false);
    expect(verifyR2FPrivacyCode("a-secret-with-at-least-32-characters", "challenge-1", "999999", hash)).toBe(false);
    expect(verifyR2FPrivacyCode("a-secret-with-at-least-32-characters", "challenge-1", "012345", "invalid")).toBe(false);
  });
});
