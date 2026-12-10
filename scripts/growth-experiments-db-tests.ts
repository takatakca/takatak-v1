// TAKATAK Intelligence OS — P1 experiment storage against the disposable CI
// database ONLY. Synthetic tenants; no customer data, no provider calls, no
// website traffic, no billing. Signed: Taktak
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { getPrisma, disconnectPrisma } from "../src/lib/db/prisma";

const TABLES = [
  "growth_experiments",
  "growth_experiment_variants",
  "growth_experiment_approvals",
  "growth_experiment_assignments",
  "growth_experiment_events",
  "growth_experiment_audits",
] as const;

const hex = (seed: string) => createHash("sha256").update(seed).digest("hex");

async function main() {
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

    console.log("Intelligence OS P1: two-tenant FKs, sticky HMAC assignment, idempotent events, append-only approvals/audits, RLS and zero Data API grants PASS");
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
