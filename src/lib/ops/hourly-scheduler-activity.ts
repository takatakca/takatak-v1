import "server-only";

import type { PrismaClient } from "@prisma/client";
import { isUuid } from "@/lib/validation/common";

const EVENT_ACTION = "scheduler.hourly.route_result";
const EVENT_ENTITY = "production_scheduler";
const SOURCES = ["github_schedule", "host_schedule", "manual"] as const;
const TASKS = ["growth-reviews-sync", "monthly-reports"] as const;

type Source = (typeof SOURCES)[number];
type Task = (typeof TASKS)[number];

type TaskResult = {
  task: Task;
  status: 200 | 500;
  completed: number;
  failed: number;
};

function isSource(value: unknown): value is Source {
  return typeof value === "string" && SOURCES.some((source) => source === value);
}

function isTask(value: unknown): value is Task {
  return typeof value === "string" && TASKS.some((task) => task === value);
}

function releaseSha(value: unknown): string | null {
  return typeof value === "string" && /^[0-9a-f]{40}$/.test(value) ? value : null;
}

/** Called only after the cron handler has checked its credential and attempted the work. */
export async function recordHourlySchedulerResult(
  prisma: PrismaClient,
  headers: Headers,
  result: TaskResult,
): Promise<boolean | undefined> {
  const runId = headers.get("x-takatak-scheduler-run");
  const source = headers.get("x-takatak-scheduler-source");
  if (!runId || !isUuid(runId) || !isSource(source)) return undefined;
  try {
    await prisma.auditLog.create({
      data: {
        action: EVENT_ACTION,
        entityType: EVENT_ENTITY,
        entityId: runId,
        metadata: {
          task: result.task, status: result.status, completed: result.completed, failed: result.failed,
          source, release: releaseSha(process.env.SOURCE_COMMIT?.trim().toLowerCase()),
        },
      },
      select: { id: true },
    });
    return true;
  } catch {
    console.error("[production-scheduler] Could not record hourly outcome:", result.task);
    return false;
  }
}

export type HourlySchedulerActivity = TaskResult & {
  id: string;
  runId: string;
  source: Source;
  release: string | null;
  recordedAt: Date;
};

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** Read by the platform admin monitor after access is verified. */
export async function loadHourlySchedulerActivity(prisma: PrismaClient): Promise<HourlySchedulerActivity[]> {
  const entries = await prisma.auditLog.findMany({
    where: {
      action: EVENT_ACTION,
      entityType: EVENT_ENTITY,
      profileId: null,
      clientId: null,
      createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    },
    select: { id: true, entityId: true, metadata: true, createdAt: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 32,
  });

  return entries.flatMap((entry) => {
    if (!entry.entityId || !isUuid(entry.entityId) || !entry.metadata || typeof entry.metadata !== "object" || Array.isArray(entry.metadata)) {
      return [];
    }
    const { task, source, status, completed, failed, release } = entry.metadata;
    if (!isTask(task) || !isSource(source) || (status !== 200 && status !== 500) || !isCount(completed) || !isCount(failed)) {
      return [];
    }
    return [{
      id: entry.id, runId: entry.entityId, task, source, status, completed, failed,
      release: releaseSha(release),
      recordedAt: entry.createdAt,
    }];
  });
}
