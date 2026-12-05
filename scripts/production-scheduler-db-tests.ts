import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { POST } from "../src/app/api/cron/scheduler-claim/route";
import { disconnectPrisma, getPrisma } from "../src/lib/db/prisma";
import { claimProductionSchedulerSlots, type ScheduledSource, type SchedulerScope } from "../src/lib/ops/production-scheduler-claim";

async function main() {
  const hostname = new URL(process.env.DATABASE_URL ?? "postgresql://invalid").hostname;
  assert.equal(process.env.EPHEMERAL_SUPABASE, "1", "Use only a disposable local database");
  assert.ok(hostname === "127.0.0.1" || hostname === "localhost", "DATABASE_URL must be loopback");
  const prisma = getPrisma();
  assert.ok(prisma);

  const runIds: string[] = [];
  const claim = (scope: SchedulerScope, source: ScheduledSource, date: string) => {
    const runId = randomUUID();
    runIds.push(runId);
    return claimProductionSchedulerSlots(prisma, { scope, source, runId, now: new Date(date) });
  };

  try {
    process.env.CRON_SECRET = "local-scheduler-verification";
    process.env.SOURCE_COMMIT = "a".repeat(40);
    const route = "http://localhost/api/cron/scheduler-claim";
    const headers = {
      Authorization: `Bearer ${process.env.CRON_SECRET}`,
      "x-takatak-scheduler-scope": "hourly",
      "x-takatak-scheduler-source": "host_schedule",
      "x-takatak-scheduler-run": randomUUID(),
    };
    assert.equal((await POST(new Request(route, { method: "POST" }))).status, 401);
    assert.equal((await POST(new Request(route, { method: "POST", headers: { ...headers, "x-takatak-scheduler-source": "manual" } }))).status, 400);
    assert.equal((await POST(new Request(route, { method: "POST", headers: { ...headers, "x-takatak-scheduler-release": "b".repeat(40) } }))).status, 409);

    const firstHour = "2020-02-03T23:07:05.000Z";
    const competing = await Promise.all([
      claim("hourly", "host_schedule", firstHour),
      claim("hourly", "github_schedule", firstHour),
      claim("hourly", "host_schedule", firstHour),
    ]);
    assert.equal(competing.filter((row) => row.runRegular).length, 1);
    assert.equal(competing.filter((row) => row.runHourly).length, 1);
    assert.deepEqual(await claim("regular", "host_schedule", "2020-02-03T23:22:05.000Z"), { runRegular: true, runHourly: false });
    assert.deepEqual(await claim("hourly", "github_schedule", "2020-02-03T23:22:06.000Z"), { runRegular: false, runHourly: false });
    assert.deepEqual(await claim("hourly", "host_schedule", "2020-02-04T00:07:05.000Z"), { runRegular: true, runHourly: true });
    console.log("Production scheduler: database reservations coordinate concurrent sources and separate each scheduled slot.");
  } finally {
    try {
      if (runIds.length) {
        await prisma.auditLog.deleteMany({
          where: { action: "scheduler.slot_claimed", entityType: "production_scheduler", OR: runIds.map((runId) => ({ metadata: { path: ["runId"], equals: runId } })) },
        });
      }
    } finally {
      await disconnectPrisma();
    }
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
