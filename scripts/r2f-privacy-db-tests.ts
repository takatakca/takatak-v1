import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { getPrisma } from "../src/lib/db/prisma";

async function main() {
  const prisma = getPrisma();
  assert.ok(prisma, "ephemeral PostgreSQL must be configured");
  const lockedTables = await prisma.$queryRaw<Array<{ relname: string; relrowsecurity: boolean }>>`
    SELECT c.relname::text AS relname, c.relrowsecurity
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND c.relname IN ('r2f_privacy_challenges', 'r2f_privacy_requests', 'r2f_privacy_request_events')
  `;
  assert.equal(lockedTables.length, 3, "all three privacy tables exist");
  assert.ok(lockedTables.every((table) => table.relrowsecurity), "RLS is enabled on every privacy table");
  const dataApiGrants = await prisma.$queryRaw<Array<{ table_name: string; grantee: string }>>`
    SELECT DISTINCT table_name::text AS table_name, grantee::text AS grantee
    FROM information_schema.role_table_grants
    WHERE table_schema = 'public'
      AND grantee IN ('anon', 'authenticated')
      AND table_name IN ('r2f_privacy_challenges', 'r2f_privacy_requests', 'r2f_privacy_request_events')
  `;
  assert.equal(dataApiGrants.length, 0, "privacy tables expose no anon/authenticated Data API grants");

  const suffix = randomUUID();
  const email = "r2f-privacy-" + suffix + "@example.test";
  const clientA = await prisma.client.create({ data: { name: "R2F privacy tenant A " + suffix } });
  const clientB = await prisma.client.create({ data: { name: "R2F privacy tenant B " + suffix } });
  try {
    await prisma.lead.create({ data: { clientId: clientA.id, name: "Synthetic R2F Data Subject", email, message: "Synthetic privacy DB test only", metadata: { consent: { marketing: true } } } });
    const challenge = await prisma.r2FPrivacyChallenge.create({
      data: { clientId: clientA.id, requestId: "code-" + suffix, email, codeHash: "a".repeat(64), language: "es", expiresAt: new Date(Date.now() + 300_000) },
    });
    const consumedOnce = await prisma.r2FPrivacyChallenge.updateMany({
      where: { id: challenge.id, consumedAt: null, attempts: { lt: 5 } },
      data: { consumedAt: new Date() },
    });
    const consumedTwice = await prisma.r2FPrivacyChallenge.updateMany({
      where: { id: challenge.id, consumedAt: null, attempts: { lt: 5 } },
      data: { consumedAt: new Date() },
    });
    assert.equal(consumedOnce.count, 1, "verified challenge can be consumed once");
    assert.equal(consumedTwice.count, 0, "verified challenge cannot be replayed");

    const request = await prisma.r2FPrivacyRequest.create({
      data: { clientId: clientA.id, requestId: "request-" + suffix, reference: "R2F-" + suffix.replace(/-/g, "").slice(0, 12).toUpperCase(), email, action: "access", status: "fulfilled", language: "es", verifiedAt: new Date(), resultCount: 1, completedAt: new Date() },
    });
    await prisma.r2FPrivacyRequestEvent.create({ data: { requestId: request.id, clientId: clientA.id, eventType: "ACCESS_EXPORT_GENERATED", metadata: { count: 1 } } });
    await assert.rejects(
      () => prisma.r2FPrivacyRequestEvent.create({ data: { requestId: request.id, clientId: clientB.id, eventType: "CROSS_TENANT_FORBIDDEN" } }),
      "event tenant must match parent privacy request tenant",
    );
    const deletionRequest = await prisma.r2FPrivacyRequest.create({
      data: { clientId: clientA.id, requestId: "delete-" + suffix, reference: "R2F-D-" + suffix.replace(/-/g, "").slice(0, 10).toUpperCase(), email, action: "deletion", status: "received", language: "fr", verifiedAt: new Date() },
    });
    const processing = await prisma.r2FPrivacyRequest.update({
      where: { id: deletionRequest.id }, data: { status: "processing" },
    });
    assert.equal(processing.status, "processing", "staff processing status persists in PostgreSQL");
    await prisma.auditLog.create({ data: { clientId: clientA.id, action: "r2f_privacy_request_fulfilled", entityType: "R2FPrivacyRequest", entityId: request.id, metadata: { action: "access" } } });
    await prisma.notification.create({ data: { clientId: clientA.id, type: "system", title: "R2F privacy request", message: "access · " + request.reference, relatedEntityType: "r2f_privacy_request", relatedEntityId: request.id } });
    const ownRequests = await prisma.r2FPrivacyRequest.findMany({ where: { clientId: clientA.id, email }, orderBy: { createdAt: "asc" }, include: { events: true } });
    const otherTenantRequests = await prisma.r2FPrivacyRequest.findMany({ where: { clientId: clientB.id, email } });
    const ownLeads = await prisma.lead.findMany({ where: { clientId: clientA.id, email } });
    const otherTenantLeads = await prisma.lead.findMany({ where: { clientId: clientB.id, email } });
    await prisma.$executeRaw`
      UPDATE "leads"
      SET "metadata" = jsonb_set(
        COALESCE("metadata", '{}'::jsonb),
        '{consent}',
        COALESCE("metadata"->'consent', '{}'::jsonb) ||
          jsonb_build_object('marketing', false, 'withdrawnAt', ${new Date().toISOString()}::text),
        true
      )
      WHERE "clientId" = ${clientA.id}::uuid AND lower("email") = ${email}
    `;
    const updatedLead = await prisma.lead.findFirst({ where: { clientId: clientA.id, email } });
    assert.equal((updatedLead?.metadata as { consent?: { marketing?: boolean } })?.consent?.marketing, false);
    assert.equal(ownRequests.length, 2);
    assert.equal(ownRequests[0]?.events.length, 1);
    assert.equal(ownRequests[0]?.events[0]?.clientId, clientA.id);
    assert.equal(otherTenantRequests.length, 0);
    assert.equal(ownLeads.length, 1);
    assert.equal(otherTenantLeads.length, 0);
    assert.equal(challenge.clientId, clientA.id);
    console.log("R2F privacy PostgreSQL persistence and tenant-isolation tests passed.");
  } finally {
    await prisma.r2FPrivacyChallenge.deleteMany({ where: { clientId: clientA.id } });
    await prisma.r2FPrivacyRequest.deleteMany({ where: { clientId: clientA.id } });
    await prisma.notification.deleteMany({ where: { clientId: clientA.id, relatedEntityType: "r2f_privacy_request" } });
    await prisma.auditLog.deleteMany({ where: { clientId: clientA.id, entityType: "R2FPrivacyRequest" } });
    await prisma.lead.deleteMany({ where: { clientId: clientA.id, email } });
    await prisma.client.deleteMany({ where: { id: { in: [clientA.id, clientB.id] } } });
    await prisma.$disconnect();
  }
}
void main().catch((error) => { console.error(error instanceof Error ? error.message : "r2f_privacy_db_test_failed"); process.exitCode = 1; });
