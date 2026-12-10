import "server-only";

import { createHmac } from "node:crypto";

/**
 * Pure policy for TAKATAK's first-party website experiments.
 * Current-main foundation recorded in the Intelligence OS mission on 2026-12-05.
 *
 * This module performs no database, cookie, network, billing or provider work.
 * Its callers must load every evidence object from authenticated server state.
 * Never construct these inputs from a browser-submitted client/site/approval
 * boolean. The module is server-only because it uses a private HMAC key.
 */

export type ExperimentStatus = "draft" | "approved" | "running" | "paused" | "completed";

export type ExperimentVariantPolicy = Readonly<{
  key: string;
  weightBps: number;
  isControl: boolean;
}>;

export type ExperimentDefinition = Readonly<{
  id: string;
  clientId: string;
  siteId: string;
  revision: number;
  status: ExperimentStatus;
  allocationBps: number;
  primaryGoalKey: string;
  startsAt?: Date | string | null;
  endsAt?: Date | string | null;
  variants: readonly ExperimentVariantPolicy[];
}>;

/** A row loaded from the canonical AnalyticsSite table, scoped by clientId. */
export type VerifiedExperimentSite = Readonly<{
  id: string;
  clientId: string;
  active: boolean;
  domainVerifiedAt: Date | string | null;
}>;

/** A persisted approval row; revision binding prevents stale approval reuse. */
export type ExperimentApprovalEvidence = Readonly<{
  experimentId: string;
  clientId: string;
  revision: number;
  approverProfileId: string;
  approvedAt: Date | string;
}>;

/** Consent evidence must be resolved from a trusted consent mechanism server-side. */
export type ExperimentConsentEvidence = Readonly<{
  status: "granted" | "denied" | "withdrawn";
  purpose: "analytics_experimentation" | string;
  version: string;
  subjectId: string;
  recordedAt: Date | string;
  expiresAt?: Date | string | null;
}>;

export type ExperimentDenialReason =
  | "disabled"
  | "tenant_mismatch"
  | "site_mismatch"
  | "site_inactive"
  | "site_unverified"
  | "not_running"
  | "approval_required"
  | "approval_stale"
  | "consent_required"
  | "consent_expired"
  | "invalid_configuration"
  | "outside_window"
  | "not_enrolled";

export type ExperimentAssignmentDecision =
  | Readonly<{
      assigned: true;
      experimentId: string;
      revision: number;
      variantKey: string;
      assignmentKeyHash: string;
    }>
  | Readonly<{ assigned: false; reason: ExperimentDenialReason }>;

export type ExperimentTransitionAction = "edit" | "approve" | "launch" | "pause" | "resume" | "complete";

export type ExperimentTransitionDecision =
  | Readonly<{ allowed: true; nextStatus: ExperimentStatus }>
  | Readonly<{
      allowed: false;
      reason:
        | "tenant_mismatch"
        | "invalid_configuration"
        | "permission_required"
        | "invalid_transition"
        | "site_mismatch"
        | "site_inactive"
        | "site_unverified"
        | "approval_required"
        | "approval_stale"
        | "outside_window";
    }>;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VARIANT_KEY_PATTERN = /^[a-z0-9][a-z0-9_-]{0,31}$/;
const GOAL_KEY_PATTERN = /^[a-z0-9_.:-]{1,64}$/;
const MAX_VARIANTS = 5;
const BASIS_POINTS = 10_000;
const HMAC_SECRET_MIN_LENGTH = 32;

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

function timestamp(value: Date | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const parsed = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function isBasisPoints(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= BASIS_POINTS;
}

export function isValidExperimentDefinition(value: unknown): value is ExperimentDefinition {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const experiment = value as Partial<ExperimentDefinition>;
  if (!isUuid(experiment.id) || !isUuid(experiment.clientId) || !isUuid(experiment.siteId)) return false;
  if (!Number.isSafeInteger(experiment.revision) || (experiment.revision ?? 0) < 1) return false;
  if (!["draft", "approved", "running", "paused", "completed"].includes(String(experiment.status))) return false;
  if (!isBasisPoints(experiment.allocationBps)) return false;
  if (typeof experiment.primaryGoalKey !== "string" || !GOAL_KEY_PATTERN.test(experiment.primaryGoalKey)) return false;
  if (!Array.isArray(experiment.variants) || experiment.variants.length < 2 || experiment.variants.length > MAX_VARIANTS) return false;

  const keys = new Set<string>();
  let totalWeight = 0;
  let controlCount = 0;
  for (const variant of experiment.variants) {
    if (!variant || typeof variant !== "object") return false;
    if (typeof variant.key !== "string" || !VARIANT_KEY_PATTERN.test(variant.key) || keys.has(variant.key)) return false;
    if (!Number.isSafeInteger(variant.weightBps) || variant.weightBps < 1 || variant.weightBps > BASIS_POINTS) return false;
    if (typeof variant.isControl !== "boolean") return false;
    keys.add(variant.key);
    totalWeight += variant.weightBps;
    if (variant.isControl) controlCount += 1;
  }
  if (totalWeight !== BASIS_POINTS || controlCount !== 1) return false;

  const start = timestamp(experiment.startsAt);
  const end = timestamp(experiment.endsAt);
  if (experiment.startsAt != null && start === null) return false;
  if (experiment.endsAt != null && end === null) return false;
  if (start !== null && end !== null && start >= end) return false;
  return true;
}

function siteDenial(
  experiment: ExperimentDefinition,
  site: VerifiedExperimentSite | null | undefined,
  nowMs: number,
): "site_mismatch" | "site_inactive" | "site_unverified" | null {
  if (!site || site.id !== experiment.siteId || site.clientId !== experiment.clientId) return "site_mismatch";
  if (site.active !== true) return "site_inactive";
  const verifiedAt = timestamp(site.domainVerifiedAt);
  if (verifiedAt === null || verifiedAt > nowMs) return "site_unverified";
  return null;
}

function approvalDenial(
  experiment: ExperimentDefinition,
  approval: ExperimentApprovalEvidence | null | undefined,
  nowMs: number,
): "approval_required" | "approval_stale" | null {
  if (!approval) return "approval_required";
  if (
    approval.experimentId !== experiment.id ||
    approval.clientId !== experiment.clientId ||
    approval.revision !== experiment.revision ||
    !isUuid(approval.approverProfileId)
  ) return "approval_stale";
  const approvedAt = timestamp(approval.approvedAt);
  if (approvedAt === null || approvedAt > nowMs) return "approval_stale";
  return null;
}

function windowIsOpen(experiment: ExperimentDefinition, nowMs: number): boolean {
  const start = timestamp(experiment.startsAt);
  const end = timestamp(experiment.endsAt);
  return (start === null || start <= nowMs) && (end === null || nowMs < end);
}

export function decideExperimentTransition(input: Readonly<{
  action: ExperimentTransitionAction;
  activeClientId: string | null; // from getServerAccessContext(), never request data
  experiment: ExperimentDefinition;
  site?: VerifiedExperimentSite | null;
  approval?: ExperimentApprovalEvidence | null;
  canManage: boolean; // server-resolved manage_services permission
  canApprove: boolean; // server-resolved approve_content permission
  now?: Date;
}>): ExperimentTransitionDecision {
  const { experiment } = input;
  if (!isValidExperimentDefinition(experiment)) return { allowed: false, reason: "invalid_configuration" };
  if (!isUuid(input.activeClientId) || input.activeClientId !== experiment.clientId) {
    return { allowed: false, reason: "tenant_mismatch" };
  }
  const nowMs = (input.now ?? new Date()).getTime();
  if (!Number.isFinite(nowMs)) return { allowed: false, reason: "invalid_configuration" };

  if (input.action === "edit") {
    return experiment.status === "draft" && input.canManage === true
      ? { allowed: true, nextStatus: "draft" }
      : { allowed: false, reason: input.canManage === true ? "invalid_transition" : "permission_required" };
  }
  if (input.action === "approve") {
    return experiment.status === "draft" && input.canApprove === true
      ? { allowed: true, nextStatus: "approved" }
      : { allowed: false, reason: input.canApprove === true ? "invalid_transition" : "permission_required" };
  }
  if (input.action === "pause" || input.action === "complete") {
    const allowedFrom = input.action === "pause" ? ["running"] : ["running", "paused"];
    if (input.canManage !== true) return { allowed: false, reason: "permission_required" };
    if (!allowedFrom.includes(experiment.status)) return { allowed: false, reason: "invalid_transition" };
    return { allowed: true, nextStatus: input.action === "pause" ? "paused" : "completed" };
  }
  if (input.action === "launch" || input.action === "resume") {
    if (input.canManage !== true) return { allowed: false, reason: "permission_required" };
    const expectedStatus = input.action === "launch" ? "approved" : "paused";
    if (experiment.status !== expectedStatus) return { allowed: false, reason: "invalid_transition" };
    const siteReason = siteDenial(experiment, input.site, nowMs);
    if (siteReason) return { allowed: false, reason: siteReason };
    const approvalReason = approvalDenial(experiment, input.approval, nowMs);
    if (approvalReason) return { allowed: false, reason: approvalReason };
    if (!windowIsOpen(experiment, nowMs)) return { allowed: false, reason: "outside_window" };
    return { allowed: true, nextStatus: "running" };
  }
  return { allowed: false, reason: "invalid_transition" };
}

/**
 * Deterministic assignment. The supplied site, approval and consent must be
 * database/consent-manager evidence loaded by the server for this request.
 * The visitor subject is an opaque UUID issued only after experimentation
 * consent; never use email, IP address, phone, auth user ID or daily visitorHash.
 */
export function assignExperimentVariant(input: Readonly<{
  enabled: boolean; // server-only feature flag; defaults OFF at the caller
  activeClientId: string | null;
  experiment: ExperimentDefinition;
  site: VerifiedExperimentSite | null;
  approval: ExperimentApprovalEvidence | null;
  consent: ExperimentConsentEvidence | null;
  globalPrivacyControl: boolean;
  hmacSecret: string; // server-only, random, >= 32 characters
  now?: Date;
}>): ExperimentAssignmentDecision {
  if (input.enabled !== true) return { assigned: false, reason: "disabled" };
  const experiment = input.experiment;
  if (!isValidExperimentDefinition(experiment)) return { assigned: false, reason: "invalid_configuration" };
  if (!isUuid(input.activeClientId) || input.activeClientId !== experiment.clientId) {
    return { assigned: false, reason: "tenant_mismatch" };
  }
  if (experiment.status !== "running") return { assigned: false, reason: "not_running" };

  const nowMs = (input.now ?? new Date()).getTime();
  if (!Number.isFinite(nowMs)) return { assigned: false, reason: "invalid_configuration" };
  const siteReason = siteDenial(experiment, input.site, nowMs);
  if (siteReason) return { assigned: false, reason: siteReason };
  const approvalReason = approvalDenial(experiment, input.approval, nowMs);
  if (approvalReason) return { assigned: false, reason: approvalReason };
  if (!windowIsOpen(experiment, nowMs)) return { assigned: false, reason: "outside_window" };

  const consent = input.consent;
  if (
    input.globalPrivacyControl !== false ||
    !consent ||
    consent.status !== "granted" ||
    consent.purpose !== "analytics_experimentation" ||
    typeof consent.version !== "string" ||
    !/^[a-zA-Z0-9._-]{1,64}$/.test(consent.version) ||
    !isUuid(consent.subjectId)
  ) return { assigned: false, reason: "consent_required" };
  const consentAt = timestamp(consent.recordedAt);
  if (consentAt === null || consentAt > nowMs) return { assigned: false, reason: "consent_required" };
  if (consent.expiresAt != null) {
    const expiresAt = timestamp(consent.expiresAt);
    if (expiresAt === null || expiresAt <= nowMs) return { assigned: false, reason: "consent_expired" };
  }
  if (typeof input.hmacSecret !== "string" || input.hmacSecret.trim() !== input.hmacSecret || Buffer.byteLength(input.hmacSecret, "utf8") < HMAC_SECRET_MIN_LENGTH) {
    return { assigned: false, reason: "invalid_configuration" };
  }
  if (experiment.allocationBps === 0) return { assigned: false, reason: "not_enrolled" };

  const subject = JSON.stringify([
    experiment.clientId,
    experiment.siteId,
    experiment.id,
    experiment.revision,
    consent.version,
    consent.subjectId,
  ]);
  const digest = createHmac("sha256", input.hmacSecret)
    .update("takatak:experiment:allocation:v1\0")
    .update(subject)
    .digest();
  const rolloutBucket = digest.readUInt32BE(0) % BASIS_POINTS;
  if (rolloutBucket >= experiment.allocationBps) return { assigned: false, reason: "not_enrolled" };

  const variantBucket = digest.readUInt32BE(4) % BASIS_POINTS;
  let cumulative = 0;
  for (const variant of experiment.variants) {
    cumulative += variant.weightBps;
    if (variantBucket < cumulative) {
      const assignmentKeyHash = createHmac("sha256", input.hmacSecret)
        .update("takatak:experiment:assignment-key:v1\0")
        .update(subject)
        .digest("hex");
      return {
        assigned: true,
        experimentId: experiment.id,
        revision: experiment.revision,
        variantKey: variant.key,
        assignmentKeyHash,
      };
    }
  }
  return { assigned: false, reason: "invalid_configuration" };
}
