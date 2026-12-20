import "server-only";

// TAKATAK Intelligence OS — P1b manager service (server-only, Prisma path).
// Draft creation and listing only: no approval, launch, assignment or event
// endpoint, no website snippet. Every query is scoped by the server-resolved
// clientId and the member's brand restriction. Signed: Taktak

import { getPrisma } from "@/lib/db/prisma";
import { isBrandAllowed, type BrandRestriction } from "@/lib/security/brand-access-policy";
import { businessBrandIdFilter } from "@/lib/security/member-brand-access";

export const EXPERIMENT_GOAL_KEYS = ["lead_submit", "call_click", "booking_request", "purchase", "signup"] as const;
export type ExperimentGoalKey = (typeof EXPERIMENT_GOAL_KEYS)[number];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ExperimentListItem = Readonly<{
  id: string;
  name: string;
  status: string;
  revision: number;
  allocationBps: number;
  primaryGoalKey: string;
  siteId: string;
  siteName: string;
  siteDomain: string;
  variantCount: number;
  updatedAt: Date;
}>;

export type ExperimentSiteOption = Readonly<{ id: string; name: string; domain: string; verified: boolean }>;

export type CreateDraftInput = Readonly<{ siteId: string; name: string; hypothesis: string; goalKey: string }>;

export type CreateDraftResult = { id: string } | { error: string };

function requirePrisma() {
  const prisma = getPrisma();
  if (!prisma) throw new Error("experiments_database_unavailable");
  return prisma;
}

export function isExperimentGoalKey(value: string): value is ExperimentGoalKey {
  return (EXPERIMENT_GOAL_KEYS as readonly string[]).includes(value);
}

/** Pure input check, shared by the action and the tests. */
export function normalizeDraftInput(input: CreateDraftInput):
  | { ok: true; siteId: string; name: string; hypothesis: string | null; goalKey: ExperimentGoalKey }
  | { ok: false; error: string } {
  const siteId = input.siteId.trim();
  if (!UUID.test(siteId)) return { ok: false, error: "Choisissez un site · Choose a website." };
  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 100) {
    return { ok: false, error: "Nommez l’expérience (2 à 100 caractères) · Name the experiment (2–100 characters)." };
  }
  const hypothesis = input.hypothesis.trim().slice(0, 2000);
  if (!isExperimentGoalKey(input.goalKey)) {
    return { ok: false, error: "Choisissez un objectif de la liste · Choose a goal from the list." };
  }
  return { ok: true, siteId, name, hypothesis: hypothesis || null, goalKey: input.goalKey };
}

export async function listExperimentSites(clientId: string, restriction: BrandRestriction = null): Promise<ExperimentSiteOption[]> {
  const sites = await requirePrisma().analyticsSite.findMany({
    where: { clientId, active: true, ...businessBrandIdFilter(restriction) },
    select: { id: true, name: true, domain: true, domainVerifiedAt: true },
    orderBy: { name: "asc" },
    take: 200,
  });
  return sites.map((site) => ({ id: site.id, name: site.name, domain: site.domain, verified: site.domainVerifiedAt !== null }));
}

export async function listExperiments(clientId: string, restriction: BrandRestriction = null): Promise<ExperimentListItem[]> {
  const prisma = requirePrisma();
  const sites = await prisma.analyticsSite.findMany({
    where: { clientId, ...businessBrandIdFilter(restriction) },
    select: { id: true, name: true, domain: true },
    take: 500,
  });
  if (sites.length === 0) return [];
  const byId = new Map(sites.map((site) => [site.id, site]));
  const rows = await prisma.growthExperiment.findMany({
    where: { clientId, siteId: { in: [...byId.keys()] } },
    select: { id: true, name: true, status: true, revision: true, allocationBps: true, primaryGoalKey: true, siteId: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take: 200,
  });
  const variants = rows.length
    ? await prisma.growthExperimentVariant.findMany({
        where: { clientId, experimentId: { in: rows.map((row) => row.id) } },
        select: { experimentId: true, revision: true },
      })
    : [];
  return rows.map((row) => {
    const site = byId.get(row.siteId)!;
    const variantCount = variants.filter((v) => v.experimentId === row.id && v.revision === row.revision).length;
    return { ...row, status: String(row.status), siteName: site.name, siteDomain: site.domain, variantCount };
  });
}

/**
 * Creates a draft with zero traffic and an audit row in one transaction.
 * Only an active, domain-verified site of the same workspace and an allowed
 * brand qualifies. Drafts never assign visitors or collect events.
 */
export async function createDraftExperiment(
  clientId: string,
  actorProfileId: string,
  input: CreateDraftInput,
  restriction: BrandRestriction = null,
): Promise<CreateDraftResult> {
  const parsed = normalizeDraftInput(input);
  if (!parsed.ok) return { error: parsed.error };
  const prisma = requirePrisma();
  const site = await prisma.analyticsSite.findFirst({
    where: { id: parsed.siteId, clientId, active: true },
    select: { id: true, businessBrandId: true, domainVerifiedAt: true },
  });
  if (!site) return { error: "Ce site n’est pas dans cet espace · This website is not in this workspace." };
  if (restriction !== null && !isBrandAllowed(restriction, site.businessBrandId)) {
    return { error: "Ce site appartient à une marque non autorisée · This website belongs to a brand you cannot manage." };
  }
  if (!site.domainVerifiedAt) {
    return { error: "Vérifiez d’abord la propriété du domaine · Verify domain ownership first." };
  }
  const created = await prisma.$transaction(async (tx) => {
    const experiment = await tx.growthExperiment.create({
      data: {
        clientId,
        siteId: site.id,
        name: parsed.name,
        hypothesis: parsed.hypothesis,
        primaryGoalKey: parsed.goalKey,
        createdByProfileId: UUID.test(actorProfileId) ? actorProfileId : null,
      },
      select: { id: true },
    });
    await tx.growthExperimentAudit.create({
      data: {
        clientId,
        experimentId: experiment.id,
        actorProfileId: UUID.test(actorProfileId) ? actorProfileId : null,
        action: "created",
        toStatus: "draft",
        revision: 1,
      },
    });
    return experiment;
  });
  return { id: created.id };
}
