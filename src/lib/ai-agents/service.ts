import "server-only";

// AI agent workforce: per-client agent settings and an approval-gated run
// queue. The gateway claims work with row locks (FOR UPDATE SKIP LOCKED), so
// two workers can never take the same run.
//
// queued ──claim──▶ running ──report ok──▶ awaiting_approval ──approve──▶ approved ──claim──▶ executing ──report ok──▶ completed
//                     │                     (or completed when approval is off)       └─reject─▶ rejected
//                     └─report fail──▶ failed                                         executing ──report fail──▶ failed

import { Prisma, type AiAgentRunStatus } from "@prisma/client";

import { clientHasGrowthFeature } from "@/lib/billing/growth/entitlements";
import { getPrisma } from "@/lib/db/prisma";
import { AI_AGENTS } from "@/lib/growth/ai-engine";
import { reviewRequiresHumanApproval } from "@/lib/reputation/review-target-model";

import { latestDueSlot, type AgentSchedule, type ScheduleKind } from "./schedule";
import { agentRunsHere, externalGatewayConfigured } from "./native-prompts";

const STALE_CLAIM_MS = 30 * 60_000;
const MAX_OUTPUT_BYTES = 64_000;

function requirePrisma() {
  const prisma = getPrisma();
  if (!prisma) throw new Error("database_unavailable");
  return prisma;
}

function agentDef(agentKey: string) {
  return AI_AGENTS.find((a) => a.key === agentKey) ?? null;
}

export interface AgentSettingView {
  key: string;
  name: string;
  mission: string;
  enabled: boolean;
  requireApproval: boolean;
  approvalLocked: boolean;
  instructions: string | null;
  schedule: ScheduleKind;
  scheduleWeekday: number | null;
  scheduleHour: number;
}

export async function listAgentSettings(clientId: string): Promise<AgentSettingView[]> {
  const rows = await requirePrisma().aiAgentSetting.findMany({ where: { clientId } });
  const byKey = new Map(rows.map((r) => [r.agentKey, r]));
  return AI_AGENTS.map((agent) => {
    const row = byKey.get(agent.key);
    return {
      key: agent.key,
      name: agent.name,
      mission: agent.mission,
      enabled: row?.enabled ?? false,
      requireApproval: agent.alwaysRequiresApproval ? true : row?.requireApproval ?? true,
      approvalLocked: Boolean(agent.alwaysRequiresApproval),
      instructions: row?.instructions ?? null,
      schedule: (row?.schedule as ScheduleKind | undefined) ?? "off",
      scheduleWeekday: row?.scheduleWeekday ?? null,
      scheduleHour: row?.scheduleHour ?? 9,
    };
  });
}

export async function saveAgentSetting(
  clientId: string,
  agentKey: string,
  input: { enabled: boolean; requireApproval: boolean; instructions: string | null; schedule?: AgentSchedule },
  now = new Date(),
): Promise<boolean> {
  const agent = agentDef(agentKey);
  if (!agent) return false;
  const prisma = requirePrisma();
  const requireApproval = agent.alwaysRequiresApproval ? true : input.requireApproval;
  const instructions = input.instructions?.trim().slice(0, 2000) || null;
  const schedule = input.schedule ?? { schedule: "off" as const, weekday: null, hour: 9 };
  const client = await prisma.client.findUnique({ where: { id: clientId }, select: { timezone: true } });
  // Start from the next slot: saving a schedule never fires a slot that already passed.
  const lastScheduledFor = latestDueSlot(now, schedule, client?.timezone ?? "America/Toronto");
  const data = {
    enabled: input.enabled,
    requireApproval,
    instructions,
    schedule: schedule.schedule,
    scheduleWeekday: schedule.weekday,
    scheduleHour: schedule.hour,
    lastScheduledFor,
  };
  await prisma.aiAgentSetting.upsert({
    where: { clientId_agentKey: { clientId, agentKey } },
    create: { clientId, agentKey, ...data },
    update: data,
  });
  return true;
}

export type RequestRunResult =
  | { ok: true; runId: string }
  | { ok: false; error: "unknown_agent" | "agent_disabled" | "already_pending" | "plan_required" | "needs_connection" };

type RequestRunInput = { trigger?: string; brief?: string | null; context?: Record<string, string | number> };

async function agentRunPrerequisiteError(
  clientId: string,
  agentKey: string,
  context: RequestRunInput["context"],
): Promise<"plan_required" | "needs_connection" | null> {
  if (!(await clientHasGrowthFeature(clientId, "ai_autopilot"))) return "plan_required";
  if (!agentRunsHere(agentKey, externalGatewayConfigured(), context)) return "needs_connection";
  return null;
}

export async function requestAgentRun(
  clientId: string,
  agentKey: string,
  input: RequestRunInput,
  profileId: string | null,
  options: { maxPending?: number } = {},
): Promise<RequestRunResult> {
  if (!agentDef(agentKey)) return { ok: false, error: "unknown_agent" };
  const prisma = requirePrisma();
  const setting = await prisma.aiAgentSetting.findUnique({ where: { clientId_agentKey: { clientId, agentKey } }, select: { enabled: true } });
  if (!setting?.enabled) return { ok: false, error: "agent_disabled" };
  const prerequisiteError = await agentRunPrerequisiteError(clientId, agentKey, input.context);
  if (prerequisiteError) return { ok: false, error: prerequisiteError };
  if (agentKey === "review_responder" && input.context?.reviewWorkflowVersion === 2) {
    const { enqueueCanonicalReviewRun } = await import("@/lib/reputation/review-run-queue");
    const payload = { ...(input.brief?.trim() ? { brief: input.brief.trim().slice(0, 2000) } : {}), ...(input.context ?? {}) };
    return enqueueCanonicalReviewRun(prisma, clientId, payload, profileId, input.trigger ?? "review_cockpit");
  }
  return enqueueStandardAgentRun(prisma, clientId, agentKey, input, profileId, options.maxPending ?? 1);
}

async function enqueueStandardAgentRun(
  prisma: Pick<Prisma.TransactionClient, "aiAgentRun">,
  clientId: string,
  agentKey: string,
  input: RequestRunInput,
  profileId: string | null,
  maxPending: number,
): Promise<RequestRunResult> {
  const pending = await prisma.aiAgentRun.count({
    where: { clientId, agentKey, status: { in: ["queued", "running", "awaiting_approval", "approved", "executing"] } },
  });
  if (pending >= maxPending) return { ok: false, error: "already_pending" };
  const brief = input.brief?.trim().slice(0, 2000) || null;
  const payload = { ...(brief ? { brief } : {}), ...(input.context ?? {}) };
  const run = await prisma.aiAgentRun.create({
    data: {
      clientId,
      agentKey,
      trigger: (input.trigger ?? "manual").slice(0, 40),
      input: Object.keys(payload).length ? payload : Prisma.JsonNull,
      requestedByProfileId: profileId,
    },
    select: { id: true },
  });
  return { ok: true, runId: run.id };
}

export interface RunView {
  id: string;
  agentKey: string;
  agentName: string;
  status: AiAgentRunStatus;
  trigger: string;
  brief: string | null;
  summary: string | null;
  preview: string | null;
  creditsDebited: number;
  error: string | null;
  createdAt: Date;
  completedAt: Date | null;
}

function outputText(output: Prisma.JsonValue | null, key: "summary" | "preview"): string | null {
  if (!output || typeof output !== "object" || Array.isArray(output)) return null;
  const record = output as Record<string, unknown>;
  // Native runs keep their text as `draft`: the approval card shows it, so nobody approves blind.
  const value = record[key] ?? (key === "preview" ? record.draft : undefined);
  return typeof value === "string" ? value.slice(0, key === "summary" ? 500 : 4000) : null;
}

export async function listAgentRuns(clientId: string, limit = 30): Promise<RunView[]> {
  const runs = await requirePrisma().aiAgentRun.findMany({ where: { clientId }, orderBy: { createdAt: "desc" }, take: limit });
  return runs.map((r) => ({
    id: r.id,
    agentKey: r.agentKey,
    agentName: agentDef(r.agentKey)?.name ?? r.agentKey,
    status: r.status,
    trigger: r.trigger,
    brief:
      r.input && typeof r.input === "object" && !Array.isArray(r.input) && typeof (r.input as Record<string, unknown>).brief === "string"
        ? ((r.input as Record<string, unknown>).brief as string)
        : null,
    summary: outputText(r.output, "summary"),
    preview: outputText(r.output, "preview"),
    creditsDebited: r.creditsDebited,
    error: r.error,
    createdAt: r.createdAt,
    completedAt: r.completedAt,
  }));
}

export async function decideAgentRun(clientId: string, runId: string, approve: boolean, profileId: string | null): Promise<boolean> {
  const result = await requirePrisma().aiAgentRun.updateMany({
    where: { id: runId, clientId, status: "awaiting_approval" },
    data: approve
      ? { status: "approved", decidedByProfileId: profileId, decidedAt: new Date() }
      : { status: "rejected", decidedByProfileId: profileId, decidedAt: new Date(), completedAt: new Date() },
  });
  return result.count === 1;
}

export async function cancelAgentRun(clientId: string, runId: string): Promise<boolean> {
  const result = await requirePrisma().aiAgentRun.updateMany({
    where: { id: runId, clientId, status: { in: ["queued", "awaiting_approval", "approved"] } },
    data: { status: "canceled", completedAt: new Date() },
  });
  return result.count === 1;
}

// ------------------------------------------------------------------ gateway

export interface ClaimedRun {
  runId: string;
  clientId: string;
  agentKey: string;
  phase: "generate" | "execute";
  input: Prisma.JsonValue | null;
  output: Prisma.JsonValue | null;
  instructions: string | null;
  requireApproval: boolean;
}

/**
 * Recovers runs whose worker vanished, then atomically claims the oldest
 * runnable one. A stale generate phase is safe to redo, so it is re-queued.
 * A stale execute phase may already have acted (posted a chat or Google
 * reply), so it is never re-run automatically: it fails for a person to check.
 */
export async function claimNextAgentRun(now = new Date()): Promise<ClaimedRun | null> {
  const prisma = requirePrisma();
  const staleBefore = new Date(now.getTime() - STALE_CLAIM_MS);
  // Native generation may have spent before its response was lost: never regenerate it.
  await prisma.aiAgentRun.updateMany({
    where: {
      status: "running", claimedAt: { lt: staleBefore },
      input: { path: ["reviewGeneration", "owner"], equals: "native_review_v1" },
    },
    data: { status: "failed", completedAt: now, error: "generation_interrupted: verify the generation receipt and credit ledger before any new request" },
  });
  await prisma.aiAgentRun.updateMany({ where: { status: "running", claimedAt: { lt: staleBefore } }, data: { status: "queued", claimedAt: null } });
  await prisma.aiAgentRun.updateMany({
    where: { status: "executing", claimedAt: { lt: staleBefore } },
    data: { status: "failed", claimedAt: null, completedAt: now, error: "execution_interrupted: the worker stopped mid-action; check whether it was published before retrying" },
  });

  const rows = await prisma.$queryRaw<Array<{ id: string; clientId: string; agentKey: string; status: AiAgentRunStatus; input: Prisma.JsonValue; output: Prisma.JsonValue }>>`
    UPDATE "ai_agent_runs" AS r
    SET "status" = (CASE WHEN r."status" = 'queued' THEN 'running' ELSE 'executing' END)::"AiAgentRunStatus",
        "claimedAt" = ${now},
        "updatedAt" = ${now}
    WHERE r."id" = (
      SELECT "id" FROM "ai_agent_runs"
      WHERE "status" IN ('queued', 'approved')
        AND ("status" = 'approved' OR COALESCE("input"->'reviewGeneration'->>'owner', '') <> 'native_review_v1')
      ORDER BY "createdAt"
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    )
    RETURNING r."id", r."clientId", r."agentKey", r."status", r."input", r."output"`;
  const row = rows[0];
  if (!row) return null;
  const setting = await prisma.aiAgentSetting.findUnique({
    where: { clientId_agentKey: { clientId: row.clientId, agentKey: row.agentKey } },
    select: { instructions: true, requireApproval: true },
  });
  return {
    runId: row.id,
    clientId: row.clientId,
    agentKey: row.agentKey,
    phase: row.status === "running" ? "generate" : "execute",
    input: row.input,
    output: row.output,
    instructions: setting?.instructions ?? null,
    requireApproval: reviewRequiresHumanApproval(row.agentKey, row.input) ? true : agentDef(row.agentKey)?.alwaysRequiresApproval ? true : setting?.requireApproval ?? true,
  };
}

export type ReportResult = { ok: true; status: AiAgentRunStatus } | { ok: false; code: "not_found" | "not_claimed" | "invalid_request" };

export async function reportAgentRun(
  runId: string,
  report: { succeeded: boolean; output?: unknown; creditsDebited?: number; error?: string | null },
): Promise<ReportResult> {
  const credits = report.creditsDebited ?? 0;
  if (!Number.isInteger(credits) || credits < 0 || credits > 100_000) return { ok: false, code: "invalid_request" };
  let output: Prisma.InputJsonValue | typeof Prisma.JsonNull | undefined;
  if (report.output !== undefined) {
    const serialized = JSON.stringify(report.output);
    if (!serialized || serialized.length > MAX_OUTPUT_BYTES) return { ok: false, code: "invalid_request" };
    const parsed = JSON.parse(serialized) as Prisma.InputJsonValue | null;
    output = parsed === null ? Prisma.JsonNull : parsed;
  }
  const prisma = requirePrisma();
  const run = await prisma.aiAgentRun.findUnique({ where: { id: runId }, select: { status: true, clientId: true, agentKey: true, input: true } });
  if (!run) return { ok: false, code: "not_found" };
  if (run.status !== "running" && run.status !== "executing") return { ok: false, code: "not_claimed" };
  const nativeInput = run.input && typeof run.input === "object" && !Array.isArray(run.input)
    ? run.input as Record<string, unknown> : {};
  const generation = nativeInput.reviewGeneration;
  if ((run.status === "running" && generation && typeof generation === "object" &&
      !Array.isArray(generation) && (generation as Record<string, unknown>).owner === "native_review_v1") ||
    (run.status === "executing" && nativeInput.reviewNativePublication != null))
    return { ok: false, code: "not_claimed" };

  let next: AiAgentRunStatus;
  if (!report.succeeded) next = "failed";
  else if (run.status === "executing") next = "completed";
  else {
    const setting = await prisma.aiAgentSetting.findUnique({
      where: { clientId_agentKey: { clientId: run.clientId, agentKey: run.agentKey } },
      select: { requireApproval: true },
    });
    const needsApproval = reviewRequiresHumanApproval(run.agentKey, run.input) ? true : agentDef(run.agentKey)?.alwaysRequiresApproval ? true : setting?.requireApproval ?? true;
    next = needsApproval ? "awaiting_approval" : "completed";
  }
  const terminal = next === "completed" || next === "failed";
  const updated = await prisma.aiAgentRun.updateMany({
    where: {
      id: runId, status: run.status,
      input: { equals: run.input === null ? Prisma.AnyNull : run.input as Prisma.InputJsonValue },
    },
    data: {
      status: next,
      ...(output !== undefined ? { output } : {}),
      creditsDebited: { increment: credits },
      error: report.succeeded ? null : (report.error ?? "failed").slice(0, 500),
      completedAt: terminal ? new Date() : null,
    },
  });
  if (updated.count !== 1) return { ok: false, code: "not_claimed" };
  return { ok: true, status: next };
}

// ---------------------------------------------------------------- triggers

/** Cron sweep: enqueue one run per due schedule slot, at most once per slot. */
export async function scheduleDueAgentRuns(now = new Date()): Promise<{ checked: number; queued: number; skipped: number; failed: number }> {
  const prisma = requirePrisma();
  const availableWorkspace = { status: { notIn: ["paused", "archived"] } } satisfies Prisma.ClientWhereInput;
  const settings = await prisma.aiAgentSetting.findMany({
    where: { enabled: true, schedule: { in: ["daily", "weekly"] }, client: availableWorkspace },
    select: {
      id: true,
      clientId: true,
      agentKey: true,
      schedule: true,
      scheduleWeekday: true,
      scheduleHour: true,
      lastScheduledFor: true,
      client: { select: { timezone: true } },
    },
    take: 5_000,
  });
  let queued = 0;
  let skipped = 0;
  let failed = 0;
  for (const setting of settings) {
    const slot = latestDueSlot(
      now,
      { schedule: setting.schedule as ScheduleKind, weekday: setting.scheduleWeekday, hour: setting.scheduleHour },
      setting.client.timezone,
    );
    if (!slot || (setting.lastScheduledFor && setting.lastScheduledFor >= slot)) continue;
    const context = { scheduledFor: slot.toISOString() };
    try {
      const canQueue = Boolean(agentDef(setting.agentKey)) &&
        !await agentRunPrerequisiteError(setting.clientId, setting.agentKey, context);
      const result = await prisma.$transaction(async (tx) => {
        // Keep the claim and the enqueue in the same transaction. An edit or
        // another tick invalidates the snapshot before it can enqueue work.
        const claim = await tx.aiAgentSetting.updateMany({
          where: {
            id: setting.id,
            enabled: true,
            schedule: setting.schedule,
            scheduleWeekday: setting.scheduleWeekday,
            scheduleHour: setting.scheduleHour,
            lastScheduledFor: setting.lastScheduledFor,
            client: { ...availableWorkspace, timezone: setting.client.timezone },
          },
          data: { lastScheduledFor: slot },
        });
        if (claim.count !== 1) return null;
        if (!canQueue) return "skipped";
        const run = await enqueueStandardAgentRun(tx, setting.clientId, setting.agentKey, { trigger: "schedule", context }, null, 1);
        return run.ok ? "queued" : "skipped";
      });
      if (result === "queued") queued += 1;
      if (result === "skipped") skipped += 1;
    } catch {
      failed += 1;
    }
  }
  if (failed > 0) console.error("[growth-agents] Failed scheduled enqueues:", failed);
  return { checked: settings.length, queued, skipped, failed };
}

/** Event trigger: a new 1–3★ rating asks the Review Responder for a draft reply. */
export async function triggerLowRatingResponder(
  clientId: string,
  review: { responseId: string; rating: number; feedback: string | null; businessName: string; source?: "takatak" | "google" },
): Promise<boolean> {
  if (review.rating > 3) return false;
  const { resolveReviewTarget } = await import("@/lib/reputation/review-target");
  const target = await resolveReviewTarget(requirePrisma(), clientId, review.source === "google" ? "google" : "takatak", review.responseId);
  if (!target) return false;
  const result = await requestAgentRun(
    clientId,
    "review_responder",
    {
      trigger: "low_rating",
      context: {
        reviewResponseId: review.responseId,
        rating: review.rating,
        feedback: (review.feedback ?? "").slice(0, 2000),
        businessName: review.businessName.slice(0, 80),
        source: target.source,
        reviewWorkflowVersion: 2,
        reviewContentHash: target.fingerprint,
      },
    },
    null,
    { maxPending: 5 },
  );
  return result.ok;
}

/** Event trigger: a visitor message asks the Chat Concierge for a reply (one pending run per conversation). */
export async function triggerChatConcierge(clientId: string, conversationId: string, message: string): Promise<boolean> {
  const prisma = requirePrisma();
  const setting = await prisma.aiAgentSetting.findUnique({
    where: { clientId_agentKey: { clientId, agentKey: "chat_concierge" } },
    select: { enabled: true },
  });
  if (!setting?.enabled) return false;
  const pendingForConversation = await prisma.aiAgentRun.count({
    where: {
      clientId,
      agentKey: "chat_concierge",
      status: { in: ["queued", "running", "awaiting_approval", "approved", "executing"] },
      input: { path: ["conversationId"], equals: conversationId },
    },
  });
  if (pendingForConversation > 0) return false;
  const result = await requestAgentRun(
    clientId,
    "chat_concierge",
    { trigger: "chat_message", context: { conversationId, message: message.slice(0, 2000) } },
    null,
    { maxPending: 50 },
  );
  return result.ok;
}

export type AgentRunAuthority =
  | { ok: true; run: { id: string; clientId: string; input: Record<string, unknown>; output: Record<string, unknown> | null; canAct: boolean } }
  | { ok: false; code: "not_found" | "not_active" };

/**
 * Resolves what a gateway call may do for a run: read while the run is being
 * worked on; act (publish) only in the execute phase, or immediately when the
 * client turned approval off for that agent.
 */
export async function authorizeAgentRun(runId: string, agentKey: string): Promise<AgentRunAuthority> {
  const prisma = requirePrisma();
  const run = await prisma.aiAgentRun.findUnique({
    where: { id: runId },
    select: { id: true, clientId: true, agentKey: true, status: true, input: true, output: true },
  });
  if (!run || run.agentKey !== agentKey) return { ok: false, code: "not_found" };
  if (run.status !== "running" && run.status !== "executing") return { ok: false, code: "not_active" };
  let canAct = run.status === "executing";
  if (run.status === "running") {
    const setting = await prisma.aiAgentSetting.findUnique({
      where: { clientId_agentKey: { clientId: run.clientId, agentKey } },
      select: { requireApproval: true },
    });
    canAct = !(agentDef(agentKey)?.alwaysRequiresApproval ?? false) && setting?.requireApproval === false && !reviewRequiresHumanApproval(agentKey, run.input);
  }
  const asObject = (v: Prisma.JsonValue | null) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
  return { ok: true, run: { id: run.id, clientId: run.clientId, input: asObject(run.input) ?? {}, output: asObject(run.output), canAct } };
}
