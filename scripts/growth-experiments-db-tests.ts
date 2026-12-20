// TAKATAK Intelligence OS — P1 experiment storage against the disposable CI
// database ONLY. Synthetic tenants; no customer data, no provider calls, no
// website traffic, no billing. Signed: Taktak
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { getPrisma, disconnectPrisma } from "../src/lib/db/prisma";
import { experimentsManagerEnabled } from "../src/lib/intelligence/experiments/flags";
import { createDraftExperiment, listExperiments, normalizeDraftInput } from "../src/lib/intelligence/experiments/service";
import { addDraftVariant, transitionExperiment, variantContent } from "../src/lib/intelligence/experiments/lifecycle";

const TABLES = [
  "growth_experiments",
  "growth_experiment_variants",
  "growth_experiment_approvals",
  "growth_experiment_assignments",
  "growth_experiment_events",
  "growth_experiment_audits",
] as const;

const hex = (seed: string) => createHash("sha256").update(seed).digest("hex");

function pureChecks() {
  assert.equal(experimentsManagerEnabled({}), false, "manager is OFF by default");
  assert.equal(experimentsManagerEnabled({ TAKATAK_EXPERIMENTS_MANAGER: "true" }), false, "only the exact value on enables it");
  assert.equal(experimentsManagerEnabled({ TAKATAK_EXPERIMENTS_MANAGER: "on" }), true);
  const site = randomUUID();
  assert.equal(normalizeDraftInput({ siteId: "x", name: "Hero", hypothesis: "", goalKey: "lead_submit" }).ok, false, "site id must be a UUID");
  assert.equal(normalizeDraftInput({ siteId: site, name: "H", hypothesis: "", goalKey: "lead_submit" }).ok, false, "name too short");
  assert.equal(normalizeDraftInput({ siteId: site, name: "Hero", hypothesis: "", goalKey: "steal_cookies" }).ok, false, "goal must be allowlisted");
  const ok = normalizeDraftInput({ siteId: site, name: "  Hero   CTA ", hypothesis: "  ", goalKey: "call_click" });
  assert.ok(ok.ok && ok.name === "Hero CTA" && ok.hypothesis === null, "input is normalized");
}

async function serviceChecks(clientA: string, clientB: string, siteA: string, siteB: string): Promise<string> {
  const actor = randomUUID();
  const unverified = await createDraftExperiment(clientA, actor, { siteId: siteA, name: "Unverified", hypothesis: "", goalKey: "lead_submit" });
  assert.ok("error" in unverified, "an unverified site cannot host a draft");
  const db = getPrisma()!;
  await db.analyticsSite.update({ where: { id: siteA }, data: { domainVerifiedAt: new Date() } });
  await db.analyticsSite.update({ where: { id: siteB }, data: { domainVerifiedAt: new Date() } });
  const cross = await createDraftExperiment(clientB, actor, { siteId: siteA, name: "Cross", hypothesis: "", goalKey: "lead_submit" });
  assert.ok("error" in cross, "tenant B cannot create a draft on tenant A's site");
  const draft = await createDraftExperiment(clientA, actor, { siteId: siteA, name: "Service draft", hypothesis: "Shorter form", goalKey: "lead_submit" });
  assert.ok("id" in draft, "a verified site in the same workspace accepts a draft");
  const row = await db.growthExperiment.findUniqueOrThrow({ where: { id: draft.id } });
  assert.equal(row.status, "draft");
  assert.equal(row.allocationBps, 0, "service drafts get zero traffic");
  assert.equal(row.createdByProfileId, actor);
  assert.equal(await db.growthExperimentAudit.count({ where: { experimentId: draft.id, action: "created" } }), 1, "draft creation is audited");
  const restricted = await createDraftExperiment(clientA, actor, { siteId: siteA, name: "Restricted", hypothesis: "", goalKey: "lead_submit" }, new Set([randomUUID()]));
  assert.ok("error" in restricted, "a brand-restricted member cannot use a site outside their brands");
  const listedB = await listExperiments(clientB);
  assert.equal(listedB.length, 0, "tenant B lists none of tenant A's experiments");
  const listedA = await listExperiments(clientA);
  assert.ok(listedA.some((item) => item.id === draft.id && item.siteName === "CI site A"), "tenant A lists its draft with its site");
  return draft.id;
}

async function lifecycleChecks(clientA: string, clientB: string, experimentId: string) {
  const db = getPrisma()!;
  const manager = randomUUID();
  const approver = randomUUID();
  const full = { canManage: true, canApprove: true } as const;
  const none = { canManage: false, canApprove: false } as const;

  assert.equal(variantContent({ headline: " Hi ", ctaLabel: "Go" }).hash, variantContent({ ctaLabel: "Go", headline: "Hi" }).hash, "content hash is canonical");

  const tooEarly = await transitionExperiment(clientA, approver, experimentId, "approve", full);
  assert.equal(tooEarly.ok, false, "a draft without 2 valid variants cannot be approved");

  assert.equal((await addDraftVariant(clientA, manager, experimentId, { key: "control", name: "Control", weightBps: 5000, isControl: true }, none)).ok, false, "adding a variant needs manage_services");
  assert.equal((await addDraftVariant(clientB, manager, experimentId, { key: "control", name: "Control", weightBps: 5000, isControl: true }, full)).ok, false, "tenant B cannot add variants to tenant A");
  assert.equal((await addDraftVariant(clientA, manager, experimentId, { key: "control", name: "Control", weightBps: 5000, isControl: true, headline: "Get a quote" }, full)).ok, true);
  assert.equal((await addDraftVariant(clientA, manager, experimentId, { key: "control", name: "Dup", weightBps: 100, isControl: false }, full)).ok, false, "variant keys are unique");
  assert.equal((await addDraftVariant(clientA, manager, experimentId, { key: "c2", name: "Second control", weightBps: 100, isControl: true }, full)).ok, false, "one control only");
  assert.equal((await addDraftVariant(clientA, manager, experimentId, { key: "b", name: "Variant B", weightBps: 5000, isControl: false, ctaLabel: "Call now" }, full)).ok, true);

  assert.equal((await transitionExperiment(clientA, approver, experimentId, "approve", { canManage: true, canApprove: false })).ok, false, "approval needs approve_content");
  assert.equal((await transitionExperiment(clientA, approver, experimentId, "launch", full)).ok, false, "a draft cannot launch before approval");
  const approved = await transitionExperiment(clientA, approver, experimentId, "approve", full);
  assert.deepEqual(approved, { ok: true, status: "approved" });
  assert.equal(await db.growthExperimentApproval.count({ where: { experimentId, revision: 1, decision: "approved", approverProfileId: approver } }), 1, "approval is recorded for this revision");
  assert.equal((await addDraftVariant(clientA, manager, experimentId, { key: "c", name: "Late", weightBps: 100, isControl: false }, full)).ok, false, "approved revisions are frozen");

  assert.equal((await transitionExperiment(clientB, manager, experimentId, "launch", full)).ok, false, "tenant B cannot launch tenant A's experiment");
  assert.equal((await transitionExperiment(clientA, manager, experimentId, "launch", { canManage: false, canApprove: true })).ok, false, "launch needs manage_services");
  assert.deepEqual(await transitionExperiment(clientA, manager, experimentId, "launch", full), { ok: true, status: "running" });
  const running = await db.growthExperiment.findUniqueOrThrow({ where: { id: experimentId } });
  assert.ok(running.startsAt instanceof Date, "launch stamps startsAt");
  assert.equal((await transitionExperiment(clientA, manager, experimentId, "launch", full)).ok, false, "a running experiment cannot launch twice");
  assert.deepEqual(await transitionExperiment(clientA, manager, experimentId, "pause", full), { ok: true, status: "paused" });
  assert.deepEqual(await transitionExperiment(clientA, manager, experimentId, "resume", full), { ok: true, status: "running" });
  assert.deepEqual(await transitionExperiment(clientA, manager, experimentId, "complete", full), { ok: true, status: "completed" });
  assert.equal((await transitionExperiment(clientA, manager, experimentId, "resume", full)).ok, false, "completed is terminal");

  const actions = (await db.growthExperimentAudit.findMany({ where: { experimentId }, orderBy: { createdAt: "asc" }, select: { action: true } })).map((row) => row.action);
  for (const expected of ["created", "variant_added", "approve", "launch", "pause", "resume", "complete"]) {
    assert.ok(actions.includes(expected), `audit trail records ${expected}`);
  }
}

async function main() {
  pureChecks();
  const db = getPrisma();
  if (!db) throw new Error("growth_experiments_db_test_requires_migrated_disposable_database");

  const clientA = randomUUID();
  const clientB = randomUUID();
  const siteA = randomUUID();
  const siteB = randomUUID();
  const experimentId = randomUUID();
  const controlId = randomUUID();
  const variantBId = randomUUID();
  const assignmentId = randomUUID();
  const suffix = randomUUID().slice(0, 8);

  try {
    await db.client.createMany({
      data: [
        { id: clientA, name: "Experiments CI Tenant A", status: "active" },
        { id: clientB, name: "Experiments CI Tenant B", status: "active" },
      ],
    });
    await db.analyticsSite.create({
      data: { id: siteA, clientId: clientA, name: "CI site A", domain: `a-${suffix}.example.test`, publicKey: `ci-exp-a-${suffix}` },
    });
    await db.analyticsSite.create({
      data: { id: siteB, clientId: clientB, name: "CI site B", domain: `b-${suffix}.example.test`, publicKey: `ci-exp-b-${suffix}` },
    });

    const experiment = await db.growthExperiment.create({
      data: { id: experimentId, clientId: clientA, siteId: siteA, name: "Hero CTA", primaryGoalKey: "lead_submit" },
    });
    assert.equal(experiment.status, "draft", "experiments start as draft");
    assert.equal(experiment.allocationBps, 0, "experiments start with zero traffic");

    await assert.rejects(
      () => db.growthExperiment.create({
        data: { clientId: clientB, siteId: siteA, name: "Cross-tenant", primaryGoalKey: "lead_submit" },
      }),
      "tenant B cannot attach an experiment to tenant A's site",
    );
    await assert.rejects(
      () => db.growthExperiment.create({
        data: { clientId: clientA, siteId: siteA, name: "Bad goal", primaryGoalKey: "DROP TABLE" },
      }),
      "goal keys are allowlisted identifiers",
    );
    await assert.rejects(
      () => db.growthExperiment.create({
        data: { clientId: clientA, siteId: siteA, name: "Too much", primaryGoalKey: "lead_submit", allocationBps: 10001 },
      }),
      "allocation cannot exceed 10000 bps",
    );

    await db.growthExperimentVariant.createMany({
      data: [
        { id: controlId, clientId: clientA, experimentId, revision: 1, key: "control", name: "Control", weightBps: 5000, isControl: true, contentHash: hex("control") },
        { id: variantBId, clientId: clientA, experimentId, revision: 1, key: "b", name: "Variant B", weightBps: 5000, contentHash: hex("b") },
      ],
    });
    await assert.rejects(
      () => db.growthExperimentVariant.create({
        data: { clientId: clientB, experimentId, revision: 1, key: "c", name: "Cross", weightBps: 100, contentHash: hex("c") },
      }),
      "variants must belong to the experiment's tenant",
    );
    await assert.rejects(
      () => db.growthExperimentVariant.create({
        data: { clientId: clientA, experimentId, revision: 1, key: "c2", name: "Second control", weightBps: 100, isControl: true, contentHash: hex("c2") },
      }),
      "exactly one control per revision",
    );
    await assert.rejects(
      () => db.growthExperimentVariant.update({ where: { id: variantBId }, data: { weightBps: 1 } }),
      "variant content is immutable",
    );

    const consentedAt = new Date(Date.now() - 60_000);
    const keyHash = hex(`${clientA}:${siteA}:${experimentId}:1:subject`);
    await db.growthExperimentAssignment.create({
      data: { id: assignmentId, clientId: clientA, experimentId, variantId: variantBId, revision: 1, assignmentKeyHash: keyHash, consentVersion: "v1", consentedAt },
    });
    await assert.rejects(
      () => db.growthExperimentAssignment.create({
        data: { clientId: clientA, experimentId, variantId: controlId, revision: 1, assignmentKeyHash: keyHash, consentVersion: "v1", consentedAt },
      }),
      "assignment is sticky per experiment revision",
    );
    await assert.rejects(
      () => db.growthExperimentAssignment.create({
        data: { clientId: clientA, experimentId, variantId: controlId, revision: 2, assignmentKeyHash: hex("rev2"), consentVersion: "v1", consentedAt },
      }),
      "assignment revision must match the variant revision",
    );
    await assert.rejects(
      () => db.growthExperimentAssignment.create({
        data: { clientId: clientA, experimentId, variantId: controlId, revision: 1, assignmentKeyHash: `${randomUUID()}`.padEnd(64, "x"), consentVersion: "v1", consentedAt },
      }),
      "only an HMAC hex digest may be stored, never a raw subject id",
    );

    await db.growthExperimentEvent.create({
      data: { clientId: clientA, experimentId, assignmentId, type: "exposure", idempotencyKey: `exp-${suffix}-00000001` },
    });
    await assert.rejects(
      () => db.growthExperimentEvent.create({
        data: { clientId: clientA, experimentId, assignmentId, type: "exposure", idempotencyKey: `exp-${suffix}-00000002` },
      }),
      "one exposure per assignment",
    );
    await assert.rejects(
      () => db.growthExperimentEvent.create({
        data: { clientId: clientA, experimentId, assignmentId, type: "conversion", idempotencyKey: `conv-${suffix}-0000001` },
      }),
      "a conversion requires an allowlisted goal key",
    );
    await db.growthExperimentEvent.create({
      data: { clientId: clientA, experimentId, assignmentId, type: "conversion", goalKey: "lead_submit", idempotencyKey: `conv-${suffix}-0000001` },
    });
    await assert.rejects(
      () => db.growthExperimentEvent.create({
        data: { clientId: clientA, experimentId, assignmentId, type: "conversion", goalKey: "lead_submit", idempotencyKey: `conv-${suffix}-0000001` },
      }),
      "a retried event cannot double-count",
    );
    await assert.rejects(
      () => db.growthExperimentEvent.create({
        data: { clientId: clientB, experimentId, assignmentId, type: "conversion", goalKey: "lead_submit", idempotencyKey: `conv-${suffix}-0000009` },
      }),
      "events must belong to the assignment's tenant",
    );

    const approval = await db.growthExperimentApproval.create({
      data: { clientId: clientA, experimentId, revision: 1, approverProfileId: randomUUID(), decision: "approved" },
    });
    await assert.rejects(
      () => db.growthExperimentApproval.update({ where: { id: approval.id }, data: { decision: "revoked" } }),
      "approvals are append-only (no update)",
    );
    await assert.rejects(
      () => db.growthExperimentApproval.delete({ where: { id: approval.id } }),
      "approvals are append-only (no direct delete)",
    );
    const audit = await db.growthExperimentAudit.create({
      data: { clientId: clientA, experimentId, action: "created", toStatus: "draft", revision: 1 },
    });
    await assert.rejects(
      () => db.growthExperimentAudit.delete({ where: { id: audit.id } }),
      "audit rows are append-only",
    );

    assert.equal(await db.growthExperiment.count({ where: { clientId: clientB } }), 0, "tenant B sees no tenant A experiments");

    const serviceDraftId = await serviceChecks(clientA, clientB, siteA, siteB);
    await lifecycleChecks(clientA, clientB, serviceDraftId);

    // Fixed trusted SQL strings only; no user input reaches catalog introspection.
    const rls = await db.$queryRawUnsafe<Array<{ relname: string; relrowsecurity: boolean }>>(
      "SELECT c.relname::text AS relname, c.relrowsecurity FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname LIKE 'growth_experiment%' AND c.relkind = 'r'",
    );
    for (const table of TABLES) {
      assert.equal(rls.find((row) => row.relname === table)?.relrowsecurity, true, `${table} must have RLS enabled`);
    }
    const grants = await db.$queryRawUnsafe<Array<{ n: number }>>(
      "SELECT COUNT(*)::int AS n FROM information_schema.role_table_grants WHERE table_schema = 'public' AND table_name LIKE 'growth_experiment%' AND grantee IN ('anon', 'authenticated', 'PUBLIC')",
    );
    assert.equal(grants[0]?.n, 0, "no anon/authenticated/PUBLIC grants on experiment tables");
    const policies = await db.$queryRawUnsafe<Array<{ n: number }>>(
      "SELECT COUNT(*)::int AS n FROM pg_catalog.pg_policies WHERE schemaname = 'public' AND tablename LIKE 'growth_experiment%'",
    );
    assert.equal(policies[0]?.n, 0, "no PostgREST policies: Prisma server path only");

    console.log("Intelligence OS P1: two-tenant FKs, sticky HMAC assignment, idempotent events, append-only approvals/audits, RLS and zero Data API grants PASS; P1b draft service (verified site, tenant + brand scope, audit, 0% traffic, flag OFF by default) PASS; P2a lifecycle (variants, approval per revision, launch/pause/resume/complete, audit) PASS");
  } finally {
    // Tenant removal cascades through the append-only guards (trigger depth > 1).
    await db.client.deleteMany({ where: { id: { in: [clientA, clientB] } } });
    const left = await db.growthExperiment.count({ where: { clientId: { in: [clientA, clientB] } } });
    assert.equal(left, 0, "tenant offboarding removes experiment data");
    await disconnectPrisma();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
