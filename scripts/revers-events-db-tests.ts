// Exercise the actual receiver and uniqueness constraints on disposable data only.
import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { POST } from "../src/app/api/v1/integrations/revers/events/route";
import { disconnectPrisma, getPrisma } from "../src/lib/db/prisma";
import { REVERS_EVENTS_PATH, REVERS_INTEGRATION_ID, sha256Hex } from "../src/lib/integrations/revers/signature";

async function checkReceiver() {
  assert.equal(process.env.EPHEMERAL_SUPABASE, "1", "Use a disposable database");
  assert.notEqual(process.env.NODE_ENV, "production");
  const url = new URL(process.env.DATABASE_URL || "");
  assert.ok(["postgres:", "postgresql:"].includes(url.protocol));
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.search, "", "Use a loopback connection without overrides");
  const prisma = getPrisma();
  assert.ok(prisma);
  const secret = randomBytes(32).toString("hex");
  process.env.TAKATAK_REVERS_HMAC_SECRET = secret;
  const event = {
    eventId: randomUUID(), eventType: "lead.created", version: "1",
    occurredAt: new Date().toISOString(), workspaceId: null, customerId: null,
    payload: { source: "contact_form", language: "fr", sourceEntityId: randomUUID() },
  };
  const second = { ...event, eventId: randomUUID() };
  const nonce = randomUUID();
  async function send(data: typeof event, requestNonce: string) {
    const body = JSON.stringify(data);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = createHmac("sha256", secret)
      .update([timestamp, requestNonce, "POST", REVERS_EVENTS_PATH, sha256Hex(body)].join(""))
      .digest("hex");
    const response = await POST(new Request("http://127.0.0.1" + REVERS_EVENTS_PATH, {
      method: "POST", body,
      headers: {
        "Content-Type": "application/json",
        "X-TAKATAK-Integration": REVERS_INTEGRATION_ID,
        "X-TAKATAK-Timestamp": timestamp,
        "X-TAKATAK-Nonce": requestNonce,
        "X-TAKATAK-Signature": signature,
      },
    }));
    return response.status;
  }
  assert.equal(await send(event, nonce), 202);
  assert.equal(await send(event, nonce), 200, "Retries of the exact event are idempotent");
  assert.equal(await send({ ...event, payload: { ...event.payload, language: "en" } }, randomUUID()), 409);
  assert.equal(await send(second, nonce), 409, "A nonce cannot admit a different event");
  assert.equal(await prisma.sourceSynchronizationEvent.count({
    where: { eventId: { in: [event.eventId, second.eventId] } },
  }), 1);
  assert.equal(await prisma.integrationRequestNonce.count({
    where: { integrationId: REVERS_INTEGRATION_ID, nonce },
  }), 1);
  assert.equal(await send(second, randomUUID()), 202, "Rejected request left no partial event");
  console.log("PASS REVERS event acceptance, identical retry, conflicts, persisted counts and new nonce");
}

checkReceiver().finally(disconnectPrisma).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
