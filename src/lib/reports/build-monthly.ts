import "server-only";

// Builds (or rebuilds) one workspace's monthly report from its own records,
// and delivers it inside the dashboard. Used by the report builder screen and
// by the automatic monthly schedule. Nothing is emailed.
import type { Prisma, PrismaClient } from "@prisma/client";

import { getGrowthReport } from "@/lib/growth/report";

import { monthlyReportPlan, REPORT_BUILDER_SOURCE } from "./monthly-builder";
import { internalReportPath } from "./export-document";
import { isDue, MONTHLY_SCHEDULE_SOURCE, monthCoveredBy, nextMonthlyRun } from "./monthly-schedule";

type BuildInput = { clientId: string; month: string; actorId: string | null; trigger: "builder" | "schedule" };

export async function buildMonthlyReportFor(prisma: PrismaClient, input: BuildInput): Promise<string | null> {
  const growth = await getGrowthReport(input.clientId, input.month);
  if (!growth) return null;
  const plan = monthlyReportPlan(growth);
  return prisma.$transaction((tx) => writeMonthlyReport(tx, input, plan));
}

async function writeMonthlyReport(
  tx: Prisma.TransactionClient,
  input: BuildInput,
  plan: ReturnType<typeof monthlyReportPlan>,
): Promise<string> {
  // The manual builder and the scheduler may build the same workspace month.
  // Serialize their lookup and write so they cannot create two reports.
  const reportKey = `monthly-report:${input.clientId}:${plan.metadata.month}`;
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${reportKey}, 0))`;
  const existing = await tx.report.findFirst({
    where: {
      clientId: input.clientId,
      businessBrandId: null,
      type: "monthly_business",
      AND: [
        { metadata: { path: ["source"], equals: REPORT_BUILDER_SOURCE } },
        { metadata: { path: ["month"], equals: plan.metadata.month } },
      ],
    },
    select: { id: true },
  });
  const data = {
    title: plan.title,
    summary: plan.summary,
    periodStart: plan.periodStart,
    periodEnd: plan.periodEnd,
    status: "ready" as const,
    metadata: { ...plan.metadata, builtBy: input.actorId, trigger: input.trigger, builtAt: new Date().toISOString() },
  };
  const report = existing
    ? await tx.report.update({ where: { id: existing.id, clientId: input.clientId, businessBrandId: null }, data, select: { id: true } })
    : await tx.report.create({ data: { ...data, clientId: input.clientId, type: "monthly_business" }, select: { id: true } });
  if (existing) {
    await tx.reportMetric.deleteMany({ where: { reportId: report.id } });
    await tx.reportSection.deleteMany({ where: { reportId: report.id } });
  }
  await tx.reportSection.createMany({
    data: plan.sections.map((section) => ({
      reportId: report.id,
      title: section.title,
      type: section.type,
      order: section.order,
      content: section.content,
      status: "ready",
    })),
  });
  await tx.reportMetric.createMany({
    data: plan.metrics.map((metric) => ({
      reportId: report.id,
      key: metric.key,
      label: metric.label,
      value: metric.value,
      unit: metric.unit,
      source: "internal",
      metadata: { month: plan.metadata.month },
    })),
  });
  return report.id;
}

/** Delivers a report inside the dashboard (share record + notification), once. */
async function deliverInDashboard(tx: Prisma.TransactionClient, clientId: string, reportId: string, title: string): Promise<void> {
  const already = await tx.reportShare.findFirst({
    where: { reportId, clientId, status: { in: ["ready_to_share", "shared_internal"] } },
    select: { id: true },
  });
  if (already) return;
  await tx.reportShare.create({ data: { reportId, clientId, status: "shared_internal", shareUrl: internalReportPath(reportId) } });
  await tx.notification.create({
    data: {
      clientId,
      type: "report_ready",
      title: "Rapport mensuel prêt · Monthly report ready",
      message: `${title} est disponible dans le tableau de bord. Aucun courriel n'a été envoyé.`.slice(0, 500),
      relatedEntityType: "report",
      relatedEntityId: reportId,
    },
  });
}

/**
 * Runs schedules that are due, least recently attempted first. The claim,
 * report, delivery and new dates share a transaction so a failed run is
 * still due, and simultaneous ticks cannot both deliver the same report.
 */
export async function runDueMonthlySchedules(
  prisma: PrismaClient,
  options: { clientId?: string; now?: Date; max?: number } = {},
): Promise<Array<{ scheduleId: string; reportId: string | null; month: string }>> {
  const now = options.now ?? new Date();
  const due = await prisma.reportSchedule.findMany({
    where: {
      ...(options.clientId ? { clientId: options.clientId } : {}),
      businessBrandId: null,
      status: "active_internal",
      frequency: "monthly",
      nextRunAt: { lte: now },
      metadata: { path: ["source"], equals: MONTHLY_SCHEDULE_SOURCE },
    },
    orderBy: [{ updatedAt: "asc" }, { nextRunAt: "asc" }, { id: "asc" }],
    take: options.max ?? 5,
    select: { id: true, clientId: true, nextRunAt: true, updatedAt: true },
  });
  const results: Array<{ scheduleId: string; reportId: string | null; month: string }> = [];
  for (const schedule of due) {
    const dueAt = schedule.nextRunAt;
    if (!dueAt || !isDue(dueAt, now)) continue;
    const month = monthCoveredBy(dueAt);
    const where = { id: schedule.id, businessBrandId: null, nextRunAt: dueAt, status: "active_internal" as const };
    try {
      const growth = await getGrowthReport(schedule.clientId, month);
      if (!growth) throw new Error("report_data_unavailable");
      const plan = monthlyReportPlan(growth);
      const reportId = await prisma.$transaction(async (tx) => {
        const claimed = await tx.reportSchedule.updateMany({
          where,
          data: { nextRunAt: nextMonthlyRun(dueAt), lastRunAt: now },
        });
        if (claimed.count !== 1) return null;
        const id = await writeMonthlyReport(tx, { clientId: schedule.clientId, month, actorId: null, trigger: "schedule" }, plan);
        await deliverInDashboard(tx, schedule.clientId, id, plan.title);
        return id;
      }, { timeout: 15_000 });
      if (reportId) results.push({ scheduleId: schedule.id, reportId, month });
    } catch {
      console.error("[reports] automatic monthly report failed");
      // Bump the attempt order without consuming the due month.
      await prisma.reportSchedule.updateMany({
        where: { ...where, updatedAt: schedule.updatedAt },
        data: { updatedAt: now },
      }).catch(() => undefined);
      results.push({ scheduleId: schedule.id, reportId: null, month });
    }
  }
  return results;
}
