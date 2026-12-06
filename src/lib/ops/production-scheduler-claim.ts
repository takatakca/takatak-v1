import "server-only";

import { Prisma, type PrismaClient } from "@prisma/client";

import { currentSchedulerSlot, schedulerPeriods } from "../../../scripts/ops/production-scheduler-time.mjs";

const action = "scheduler.slot_claimed";
const entityType = "production_scheduler";

export type SchedulerScope = "regular" | "hourly";
export type ScheduledSource = "github_schedule" | "host_schedule";

export async function claimProductionSchedulerSlots(
  prisma: PrismaClient,
  input: { scope: SchedulerScope; source: ScheduledSource; runId: string; now: Date },
) {
  const regularStart = currentSchedulerSlot(input.now.getTime(), schedulerPeriods.regular);
  const hourlyStart = currentSchedulerSlot(input.now.getTime(), schedulerPeriods.hourly);
  const regularKey = `regular:${new Date(regularStart).toISOString()}`;
  const hourlyKey = `hourly:${new Date(hourlyStart).toISOString()}`;
  const keys = input.scope === "hourly" ? [regularKey, hourlyKey] : [regularKey];
  return prisma.$transaction(async (tx) => {
    // Both trigger sources use the same short lock. Release it before calling any workers.
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended('takatak-production-scheduler', 0))`;
    const occupied = await tx.auditLog.findMany({
      where: { action, entityType, entityId: { in: keys }, createdAt: { gte: new Date(hourlyStart - 60_000) } },
      select: { entityId: true },
    });
    const occupiedKeys = new Set(occupied.map((row) => row.entityId));
    const claimed = keys.filter((key) => !occupiedKeys.has(key));
    if (claimed.length) {
      await tx.auditLog.createMany({
        data: claimed.map((entityId) => ({ action, entityType, entityId, metadata: { runId: input.runId, source: input.source } })),
      });
    }
    return { runRegular: claimed.includes(regularKey), runHourly: claimed.includes(hourlyKey) };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}
