import assert from "node:assert/strict";

import {
  assignExperimentVariant,
  decideExperimentTransition,
  isValidExperimentDefinition,
  type ExperimentApprovalEvidence,
  type ExperimentConsentEvidence,
  type ExperimentDefinition,
  type VerifiedExperimentSite,
} from "../src/lib/intelligence/experiments/policy";

const CLIENT_A = "11111111-1111-4111-8111-111111111111";
const CLIENT_B = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const SITE_A = "22222222-2222-4222-8222-222222222222";
const EXPERIMENT_A = "33333333-3333-4333-8333-333333333333";
const APPROVER = "44444444-4444-4444-8444-444444444444";
const VISITOR = "55555555-5555-4555-8555-555555555555";
const SECRET = "synthetic-only-experiment-hmac-secret-not-production";
const NOW = new Date("2026-12-05T22:00:00.000Z");

function experiment(overrides: Partial<ExperimentDefinition> = {}): ExperimentDefinition {
  return {
    id: EXPERIMENT_A,
    clientId: CLIENT_A,
    siteId: SITE_A,
    revision: 1,
    status: "running",
    allocationBps: 10_000,
    primaryGoalKey: "purchase_complete",
    startsAt: new Date("2026-12-01T00:00:00.000Z"),
    endsAt: new Date("2027-01-01T00:00:00.000Z"),
    variants: [
      { key: "control", weightBps: 5000, isControl: true },
      { key: "candidate", weightBps: 5000, isControl: false },
    ],
    ...overrides,
  };
}

function site(overrides: Partial<VerifiedExperimentSite> = {}): VerifiedExperimentSite {
  return {
    id: SITE_A,
    clientId: CLIENT_A,
    active: true,
    domainVerifiedAt: new Date("2026-11-20T12:00:00.000Z"),
    ...overrides,
  };
}

function approval(overrides: Partial<ExperimentApprovalEvidence> = {}): ExperimentApprovalEvidence {
  return {
    experimentId: EXPERIMENT_A,
    clientId: CLIENT_A,
    revision: 1,
    approverProfileId: APPROVER,
    approvedAt: new Date("2026-12-01T12:00:00.000Z"),
    ...overrides,
  };
}

function consent(overrides: Partial<ExperimentConsentEvidence> = {}): ExperimentConsentEvidence {
  return {
    status: "granted",
    purpose: "analytics_experimentation",
    version: "privacy-2026-12",
    subjectId: VISITOR,
    recordedAt: new Date("2026-12-05T21:00:00.000Z"),
    expiresAt: new Date("2027-12-05T21:00:00.000Z"),
    ...overrides,
  };
}

function assignment(overrides: Partial<Parameters<typeof assignExperimentVariant>[0]> = {}) {
  return assignExperimentVariant({
    enabled: true,
    activeClientId: CLIENT_A,
    experiment: experiment(),
    site: site(),
    approval: approval(),
    consent: consent(),
    globalPrivacyControl: false,
    hmacSecret: SECRET,
    now: NOW,
    ...overrides,
  });
}

function transition(overrides: Partial<Parameters<typeof decideExperimentTransition>[0]> = {}) {
  return decideExperimentTransition({
    action: "launch",
    activeClientId: CLIENT_A,
    experiment: experiment({ status: "approved" }),
    site: site(),
    approval: approval(),
    canManage: true,
    canApprove: true,
    now: NOW,
    ...overrides,
  });
}

function pass(name: string): void {
  console.log(`PASS ${name}`);
}

assert.equal(isValidExperimentDefinition(experiment()), true);
pass("valid experiment contract accepts two balanced variants and one control");

const first = assignment();
assert.equal(first.assigned, true);
if (first.assigned) {
  assert.equal(first.experimentId, EXPERIMENT_A);
  assert.equal(first.revision, 1);
  assert.ok(["control", "candidate"].includes(first.variantKey));
  assert.match(first.assignmentKeyHash, /^[a-f0-9]{64}$/);
  assert.ok(!JSON.stringify(first).includes(VISITOR));
  assert.ok(!JSON.stringify(first).includes(SECRET));
}
assert.deepEqual(assignment(), first);
pass("HMAC allocation is deterministic and does not return the visitor UUID or secret");

assert.deepEqual(assignment({ enabled: false }), { assigned: false, reason: "disabled" });
assert.deepEqual(assignment({ activeClientId: CLIENT_B }), { assigned: false, reason: "tenant_mismatch" });
assert.deepEqual(assignment({ activeClientId: null }), { assigned: false, reason: "tenant_mismatch" });
assert.deepEqual(assignment({ experiment: experiment({ clientId: CLIENT_B }) }), { assigned: false, reason: "tenant_mismatch" });
pass("feature flag and active-workspace mismatch fail closed");

assert.deepEqual(assignment({ site: site({ clientId: CLIENT_B }) }), { assigned: false, reason: "site_mismatch" });
assert.deepEqual(assignment({ site: site({ id: CLIENT_B }) }), { assigned: false, reason: "site_mismatch" });
assert.deepEqual(assignment({ site: site({ active: false }) }), { assigned: false, reason: "site_inactive" });
assert.deepEqual(assignment({ site: site({ domainVerifiedAt: null }) }), { assigned: false, reason: "site_unverified" });
assert.deepEqual(assignment({ site: site({ domainVerifiedAt: new Date("2026-12-06T00:00:00.000Z") }) }), { assigned: false, reason: "site_unverified" });
pass("only the active, domain-verified first-party site bound to the current client can run");

assert.deepEqual(assignment({ approval: null }), { assigned: false, reason: "approval_required" });
assert.deepEqual(assignment({ approval: approval({ revision: 2 }) }), { assigned: false, reason: "approval_stale" });
assert.deepEqual(assignment({ approval: approval({ clientId: CLIENT_B }) }), { assigned: false, reason: "approval_stale" });
assert.deepEqual(assignment({ approval: approval({ approverProfileId: "not-a-profile" }) }), { assigned: false, reason: "approval_stale" });
pass("missing, foreign or stale revision approvals fail closed");

assert.deepEqual(assignment({ consent: null }), { assigned: false, reason: "consent_required" });
assert.deepEqual(assignment({ consent: consent({ status: "withdrawn" }) }), { assigned: false, reason: "consent_required" });
assert.deepEqual(assignment({ consent: consent({ status: "denied" }) }), { assigned: false, reason: "consent_required" });
assert.deepEqual(assignment({ consent: consent({ purpose: "marketing" }) }), { assigned: false, reason: "consent_required" });
assert.deepEqual(assignment({ consent: consent({ version: "" }) }), { assigned: false, reason: "consent_required" });
assert.deepEqual(assignment({ consent: consent({ subjectId: "visitor@example.test" }) }), { assigned: false, reason: "consent_required" });
assert.deepEqual(assignment({ consent: consent({ recordedAt: new Date("2026-12-06T00:00:00.000Z") }) }), { assigned: false, reason: "consent_required" });
assert.deepEqual(assignment({ consent: consent({ expiresAt: new Date("2026-12-05T21:59:59.000Z") }) }), { assigned: false, reason: "consent_expired" });
assert.deepEqual(assignment({ globalPrivacyControl: true }), { assigned: false, reason: "consent_required" });
assert.deepEqual(assignment({ globalPrivacyControl: undefined as unknown as boolean }), { assigned: false, reason: "consent_required" });
assert.deepEqual(assignment({ consent: consent({ version: "not a valid version!" }) }), { assigned: false, reason: "consent_required" });
pass("explicit purpose-bound consent, withdrawal, expiry and Global Privacy Control are enforced");

assert.deepEqual(assignment({ hmacSecret: "too-short" }), { assigned: false, reason: "invalid_configuration" });
assert.deepEqual(assignment({ experiment: experiment({ status: "paused" }) }), { assigned: false, reason: "not_running" });
assert.deepEqual(assignment({ experiment: experiment({ startsAt: new Date("2026-12-06T00:00:00.000Z") }) }), { assigned: false, reason: "outside_window" });
assert.deepEqual(assignment({ experiment: experiment({ endsAt: NOW }) }), { assigned: false, reason: "outside_window" });
assert.deepEqual(assignment({ experiment: experiment({ allocationBps: 0 }) }), { assigned: false, reason: "not_enrolled" });
pass("secret length, lifecycle, start/end window and zero rollout are fail-closed");

for (const invalid of [
  experiment({ allocationBps: 10_001 }),
  experiment({ variants: [{ key: "control", weightBps: 5000, isControl: true }, { key: "candidate", weightBps: 4999, isControl: false }] }),
  experiment({ variants: [{ key: "control", weightBps: 5000, isControl: true }, { key: "control", weightBps: 5000, isControl: false }] }),
  experiment({ variants: [{ key: "control", weightBps: 5000, isControl: true }, { key: "candidate", weightBps: 5000, isControl: true }] }),
  experiment({ variants: [{ key: "control", weightBps: 10000, isControl: true }] }),
  experiment({ primaryGoalKey: "Invalid Goal!" }),
  experiment({ revision: 0 }),
  experiment({ endsAt: new Date("2026-11-30T00:00:00.000Z") }),
]) {
  assert.equal(isValidExperimentDefinition(invalid), false);
  assert.deepEqual(assignment({ experiment: invalid }), { assigned: false, reason: "invalid_configuration" });
}
assert.deepEqual(assignment({ experiment: null as unknown as ExperimentDefinition }), { assigned: false, reason: "invalid_configuration" });
pass("invalid weights, controls, identifiers, goals and windows are rejected");

assert.deepEqual(transition(), { allowed: true, nextStatus: "running" });
assert.deepEqual(transition({ action: "edit", experiment: experiment({ status: "draft" }) }), { allowed: true, nextStatus: "draft" });
assert.deepEqual(transition({ action: "approve", experiment: experiment({ status: "draft" }) }), { allowed: true, nextStatus: "approved" });
assert.deepEqual(transition({ action: "pause", experiment: experiment({ status: "running" }) }), { allowed: true, nextStatus: "paused" });
assert.deepEqual(transition({ action: "resume", experiment: experiment({ status: "paused" }) }), { allowed: true, nextStatus: "running" });
assert.deepEqual(transition({ action: "complete", experiment: experiment({ status: "paused" }) }), { allowed: true, nextStatus: "completed" });
assert.deepEqual(transition({ canManage: false }), { allowed: false, reason: "permission_required" });
assert.deepEqual(transition({ action: "approve", canApprove: false, experiment: experiment({ status: "draft" }) }), { allowed: false, reason: "permission_required" });
assert.deepEqual(transition({ approval: approval({ revision: 3 }) }), { allowed: false, reason: "approval_stale" });
assert.deepEqual(transition({ site: site({ domainVerifiedAt: null }) }), { allowed: false, reason: "site_unverified" });
assert.deepEqual(transition({ activeClientId: CLIENT_B }), { allowed: false, reason: "tenant_mismatch" });
assert.deepEqual(transition({ action: "launch", experiment: experiment({ status: "running" }) }), { allowed: false, reason: "invalid_transition" });
assert.deepEqual(transition({ action: "pause", experiment: experiment({ status: "completed" }) }), { allowed: false, reason: "invalid_transition" });
pass("lifecycle transitions require the correct workspace, role, site and revision-bound approval");

console.log("PASS all TAKATAK Intelligence OS experiment policy checks.");
