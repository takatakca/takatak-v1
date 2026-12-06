import "server-only";

// TAKATAK Intelligence OS — P2a lifecycle service (server-only, Prisma path).
// Draft variants, approval and status transitions. Every decision goes through
// the P0 policy (decideExperimentTransition); every change is audited in the
// same transaction and guarded by an optimistic status check. No visitor
// assignment, no event collection, no website change. Signed: Taktak

import { createHash } from "node:crypto";

import { getPrisma } from "@/lib/db/prisma";
import { isBrandAllowed, type BrandRestriction } from "@/lib/security/brand-access-policy";
import {
  decideExperimentTransition,
  type ExperimentApprovalEvidence,
  type ExperimentDefinition,
  type ExperimentStatus,
  type ExperimentTransitionAction,
} from "@/lib/intelligence/experiments/policy";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VARIANT_KEY = /^[a-z0-9][a-z0-9_-]{0,31}$/;
const MAX_VARIANTS = 5;
const ACTIONS: readonly ExperimentTransitionAction[] = ["approve", "launch", "pause", "resume", "complete"];

export type LifecyclePermissions = Readonly<{ canManage: boolean; canApprove: boolean }>;
export type LifecycleResult = { ok: true; status?: ExperimentStatus } | { ok: false; error: string };

export type DraftVariantInput = Readonly<{ key: string; name: string; weightBps: number; isControl: boolean; headline?: string; ctaLabel?: string }>;

function requirePrisma() {
  const prisma = getPrisma();
  if (!prisma) throw new Error("experiments_database_unavailable");
  return prisma;
}

export function isLifecycleAction(value: string): value is ExperimentTransitionAction {
  return (ACTIONS as readonly string[]).includes(value);
}

/** Bounded, text-only variant content; its SHA-256 is stored with the row. */
export function variantContent(input: Pick<DraftVariantInput, "headline" | "ctaLabel">): { json: Record<string, string>; hash: string } {
  const json: Record<string, string> = {};
  const headline = (input.headline ?? "").trim().slice(0, 160);
  const ctaLabel = (input.ctaLabel ?? "").trim().slice(0, 60);
  if (headline) json.headline = headline;
  if (ctaLabel) json.ctaLabel = ctaLabel;
  const canonical = JSON.stringify(Object.keys(json).sort().map((key) => [key, json[key]]));
  return { json, hash: createHash("sha256").update(canonical).digest("hex") };
}

const DENIAL_TEXT: Record<string, string> = {
  tenant_mismatch: "Cette expérience n’est pas dans cet espace · This experiment is not in this workspace.",
  invalid_configuration: "Il faut 2 à 5 variantes, un seul témoin et 100 % de poids total · Needs 2–5 variants, exactly one control and weights totalling 100%.",
  permission_required: "Vous n’avez pas la permission pour cette étape · You do not have permission for this step.",
  invalid_transition: "Cette étape n’est pas possible dans l’état actuel · This step is not possible in the current status.",
  site_mismatch: "Le site ne correspond pas · The website does not match.",
  site_inactive: "Le site est désactivé · The website is inactive.",
  site_unverified: "La propriété du domaine n’est pas vérifiée · Domain ownership is not verified.",
  approval_required: "Une approbation de cette révision est requise · This revision needs an approval.",
  approval_stale: "L’approbation ne couvre pas cette révision · The approval does not cover this revision.",
  outside_window: "En dehors de la période prévue · Outside the scheduled window.",
};

async function loadScopedExperiment(clientId: string, experimentId: string, restriction: BrandRestriction) {
  if (!UUID.test(experimentId)) return null;
  const prisma = requirePrisma();
  const experiment = await prisma.growthExperiment.findFirst({ where: { id: experimentId, clientId } });
  if (!experiment) return null;
  const site = await prisma.analyticsSite.findFirst({
    where: { id: experiment.siteId, clientId },
    select: { id: true, clientId: true, active: true, domainVerifiedAt: true, businessBrandId: true },
  });
  if (!site) return null;
  if (restriction !== null && !isBrandAllowed(restriction, site.businessBrandId)) return null;
  return { experiment, site };
}

export async function addDraftVariant(
  clientId: string,
  actorProfileId: string,
  experimentId: string,
  input: DraftVariantInput,
  permissions: LifecyclePermissions,
  restriction: BrandRestriction = null,
): Promise<LifecycleResult> {
  if (!permissions.canManage) return { ok: false, error: DENIAL_TEXT.permission_required };
  const key = input.key.trim().toLowerCase();
  const name = input.name.trim().replace(/\s+/g, " ");
  if (!VARIANT_KEY.test(key)) return { ok: false, error: "Clé : minuscules, chiffres, - ou _ · Key: lowercase letters, digits, - or _." };
  if (name.length < 1 || name.length > 80) return { ok: false, error: "Nommez la variante · Name the variant." };
  if (!Number.isSafeInteger(input.weightBps) || input.weightBps < 1 || input.weightBps > 10_000) {
    return { ok: false, error: "Poids entre 0,01 % et 100 % · Weight between 0.01% and 100%." };
  }
  const scoped = await loadScopedExperiment(clientId, experimentId, restriction);
  if (!scoped) return { ok: false, error: DENIAL_TEXT.tenant_mismatch };
  const { experiment } = scoped;
  if (experiment.status !== "draft") return { ok: false, error: DENIAL_TEXT.invalid_transition };
  const prisma = requirePrisma();
  const existing = await prisma.growthExperimentVariant.findMany({
    where: { clientId, experimentId, revision: experiment.revision },
    select: { key: true, isControl: true },
  });
  if (existing.length >= MAX_VARIANTS) return { ok: false, error: "Maximum 5 variantes · At most 5 variants." };
  if (existing.some((variant) => variant.key === key)) return { ok: false, error: "Cette clé existe déjà · This key already exists." };
  if (input.isControl && existing.some((variant) => variant.isControl)) return { ok: false, error: "Il y a déjà un témoin · There is already a control." };
  const content = variantContent(input);
  await prisma.$transaction(async (tx) => {
    await tx.growthExperimentVariant.create({
      data: {
        clientId,
        experimentId,
        revision: experiment.revision,
        key,
        name,
        weightBps: input.weightBps,
        isControl: input.isControl,
        contentJson: content.json,
        contentHash: content.hash,
      },
    });
    await tx.growthExperimentAudit.create({
      data: {
        clientId,
        experimentId,
        actorProfileId: UUID.test(actorProfileId) ? actorProfileId : null,
        action: "variant_added",
        fromStatus: "draft",
        toStatus: "draft",
        revision: experiment.revision,
      },
    });
  });
  return { ok: true, status: "draft" };
}

export async function transitionExperiment(
  clientId: string,
  actorProfileId: string,
  experimentId: string,
  action: ExperimentTransitionAction,
  permissions: LifecyclePermissions,
  restriction: BrandRestriction = null,
  now: Date = new Date(),
): Promise<LifecycleResult> {
  if (!isLifecycleAction(action)) return { ok: false, error: DENIAL_TEXT.invalid_transition };
  if (!UUID.test(actorProfileId)) return { ok: false, error: DENIAL_TEXT.permission_required };
  const scoped = await loadScopedExperiment(clientId, experimentId, restriction);
  if (!scoped) return { ok: false, error: DENIAL_TEXT.tenant_mismatch };
  const { experiment, site } = scoped;
  const prisma = requirePrisma();

  const variants = await prisma.growthExperimentVariant.findMany({
    where: { clientId, experimentId, revision: experiment.revision },
    select: { key: true, weightBps: true, isControl: true },
    orderBy: { createdAt: "asc" },
  });
  // The latest decision for this revision wins: a later revocation voids an approval.
  const latestDecision = await prisma.growthExperimentApproval.findFirst({
    where: { clientId, experimentId, revision: experiment.revision },
    orderBy: { decidedAt: "desc" },
  });
  const approval: ExperimentApprovalEvidence | null =
    latestDecision && latestDecision.decision === "approved"
      ? {
          experimentId: latestDecision.experimentId,
          clientId: latestDecision.clientId,
          revision: latestDecision.revision,
          approverProfileId: latestDecision.approverProfileId,
          approvedAt: latestDecision.decidedAt,
        }
      : null;

  const definition: ExperimentDefinition = {
    id: experiment.id,
    clientId: experiment.clientId,
    siteId: experiment.siteId,
    revision: experiment.revision,
    status: experiment.status as ExperimentStatus,
    allocationBps: experiment.allocationBps,
    primaryGoalKey: experiment.primaryGoalKey,
    startsAt: experiment.startsAt,
    endsAt: experiment.endsAt,
    variants,
  };
  const decision = decideExperimentTransition({
    action,
    activeClientId: clientId,
    experiment: definition,
    site: { id: site.id, clientId: site.clientId, active: site.active, domainVerifiedAt: site.domainVerifiedAt },
    approval,
    canManage: permissions.canManage,
    canApprove: permissions.canApprove,
    now,
  });
  if (!decision.allowed) return { ok: false, error: DENIAL_TEXT[decision.reason] ?? DENIAL_TEXT.invalid_transition };

  const fromStatus = experiment.status;
  const toStatus = decision.nextStatus;
  const stamp: { startsAt?: Date; pausedAt?: Date; completedAt?: Date } = {};
  if (action === "launch" && !experiment.startsAt) stamp.startsAt = now;
  if (action === "pause") stamp.pausedAt = now;
  if (action === "complete") stamp.completedAt = now;

  const applied = await prisma.$transaction(async (tx) => {
    if (action === "approve") {
      await tx.growthExperimentApproval.create({
        data: { clientId, experimentId, revision: experiment.revision, approverProfileId: actorProfileId, decision: "approved" },
      });
    }
    const updated = await tx.growthExperiment.updateMany({
      where: { id: experimentId, clientId, status: fromStatus, revision: experiment.revision },
      data: { status: toStatus, ...stamp },
    });
    if (updated.count !== 1) throw new Error("experiment_transition_conflict");
    await tx.growthExperimentAudit.create({
      data: { clientId, experimentId, actorProfileId, action, fromStatus, toStatus, revision: experiment.revision },
    });
    return true;
  }).catch((error: unknown) => {
    if (error instanceof Error && error.message === "experiment_transition_conflict") return false;
    throw error;
  });
  if (!applied) return { ok: false, error: "L’expérience a changé entre-temps, rechargez · The experiment changed meanwhile; reload." };
  return { ok: true, status: toStatus };
}
