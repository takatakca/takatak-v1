// Report builder (/dashboard/reports/builder): a monthly report built from
// the workspace's own numbers. Pure checks plus source guards; no database.
// Run: npm run qa:report-builder
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { nextContainerSchedulerTick } from "./ops/production-scheduler-time.mjs";

import { buildableMonths, isBuildableMonth, monthlyReportPlan, REPORT_BUILDER_SOURCE, type BuilderNumbers } from "../src/lib/reports/monthly-builder";
import { isDue, monthCoveredBy, nextMonthlyRun } from "../src/lib/reports/monthly-schedule";
import { assembleReportsOverview } from "../src/lib/reports/overview-state";
import type { ReportDraftSummary, ReportMetricSummary, ReportScheduleSummary, ReportTemplateSummary, ReportingDataSource } from "../src/lib/reports/types";

const zero: BuilderNumbers = {
  pageviews: 0, visits: 0, conversions: 0, ratings: 0, averageRating: null, publicReviewClicks: 0,
  requestsSent: 0, conversations: 0, leads: 0, aiRunsCompleted: 0, creditsUsed: 0, adImpressions: 0, adClicks: 0,
};
const month = { key: "2026-10", start: new Date(Date.UTC(2026, 9, 1)), end: new Date(Date.UTC(2026, 10, 1)), label: "octobre 2026" };

// 1. Months: this month and the 11 before, nothing in the future or malformed.
const now = new Date(Date.UTC(2026, 10, 21));
const months = buildableMonths(now);
assert.equal(months.length, 12);
assert.equal(months[0], "2026-11");
assert.equal(months[11], "2025-12");
assert.ok(isBuildableMonth("2026-10", now));
for (const bad of ["2026-12", "2025-11", "2026-1", "2026-10' OR 1=1", ""]) assert.ok(!isBuildableMonth(bad, now), bad);

// 2. The plan uses the numbers as they are, with the comparison to last month.
const plan = monthlyReportPlan({
  clientName: "Bistro Test",
  month,
  current: { ...zero, visits: 120, pageviews: 300, conversions: 9, leads: 4, ratings: 3, averageRating: 4.7 },
  previous: { ...zero, visits: 100, conversions: 9, leads: 0 },
  topPages: [{ label: "/menu", count: 80 }],
  topSources: [],
  highlights: ["Visites du site en hausse de 20 % par rapport au mois précédent."],
});
assert.match(plan.title, /octobre 2026/);
assert.equal(plan.periodStart.toISOString(), month.start.toISOString());
assert.equal(plan.periodEnd.toISOString(), month.end.toISOString());
assert.deepEqual(plan.metadata, { source: REPORT_BUILDER_SOURCE, month: "2026-10", version: 1 });
assert.equal(plan.metrics.length, 13);
assert.equal(plan.metrics.find((m) => m.key === "visits")?.value, "120");
assert.equal(plan.metrics.find((m) => m.key === "averageRating")?.unit, "/ 5");
const comparison = plan.sections.find((s) => s.type === "metrics")!.content;
assert.match(comparison, /120 \(\+20 %\)/);
assert.match(comparison, /Actions de contact[^\n]*9 \(stable\)/);
assert.match(comparison, /Prospects[^\n]*4 \(nouveau/);
assert.match(plan.sections.find((s) => s.type === "notes")!.content, /\/menu \(80\)/);
assert.match(plan.sections.find((s) => s.type === "notes")!.content, /aucune donnée/);

// 3. An empty month says so; no number is invented.
const empty = monthlyReportPlan({ clientName: "Vide", month, current: zero, previous: zero, topPages: [], topSources: [], highlights: ["Aucune activité enregistrée ce mois-ci."] });
assert.equal(empty.metrics.find((m) => m.key === "averageRating")?.value, "—");
assert.equal(empty.metrics.find((m) => m.key === "averageRating")?.unit, null);
assert.ok(empty.metrics.filter((m) => m.key !== "averageRating").every((m) => m.value === "0"));

// 4. The action is scoped to the active workspace, checks roles and month, and sends nothing.
const action = readFileSync("src/app/dashboard/reports/builder/actions.ts", "utf8");
assert.ok(action.indexOf("isBuildableMonth(month)") < action.indexOf("buildMonthlyReportFor("), "the month is checked first");
assert.match(action, /access\.mode !== "client_scoped"/);
assert.match(action, /hasEffectivePermission\(access, "view_reports"\)/);
assert.match(action, /hasEffectivePermission\(access, "create_content"\)/);
assert.match(action, /buildMonthlyReportFor\(prisma, \{ clientId: access\.activeClientId/);
assert.match(readFileSync("src/lib/reports/build-monthly.ts", "utf8"), /where: \{\s*clientId: input\.clientId,\s*businessBrandId: null,\s*type: "monthly_business"/, "a rebuild only ever touches this workspace's report");
assert.doesNotMatch(action, /sendEmail|resend|nodemailer|fetch\(/i, "building a report sends nothing");
const page = readFileSync("src/app/dashboard/reports/builder/page.tsx", "utf8");
assert.doesNotMatch(page, /disabled|Coming soon|Phase \d/, "no dead controls on the client screen");
assert.match(page, /export\/pdf\?id=/);
assert.doesNotMatch(readFileSync("src/lib/dashboard/dashboard-config.ts", "utf8"), /"\/dashboard\/reports\/builder",\n/, "the builder is no longer staff-only");

// 5. Automatic monthly report: runs on the 1st (12:00 UTC) and covers the month that just ended.
assert.equal(nextMonthlyRun(new Date(Date.UTC(2026, 10, 21, 8))).toISOString(), "2026-12-01T12:00:00.000Z");
assert.equal(nextMonthlyRun(new Date(Date.UTC(2026, 11, 31, 23))).toISOString(), "2027-01-01T12:00:00.000Z");
assert.equal(monthCoveredBy(new Date("2026-12-01T12:00:00Z")), "2026-11");
assert.equal(monthCoveredBy(new Date("2027-01-01T12:00:00Z")), "2026-12");
assert.ok(isDue(new Date("2026-12-01T12:00:00Z"), new Date("2026-12-01T12:00:00Z")));
assert.ok(!isDue(new Date("2026-12-01T12:00:00Z"), new Date("2026-12-01T11:59:00Z")));
assert.ok(!isDue(null, new Date()));
const runner = readFileSync("src/lib/reports/build-monthly.ts", "utf8");
const scheduled = runner.slice(runner.indexOf("export async function runDueMonthlySchedules"));
assert.match(scheduled, /const where = \{ id: schedule\.id, businessBrandId: null, nextRunAt: dueAt, status: "active_internal" as const \}/);
assert.match(scheduled, /prisma\.\$transaction\(async \(tx\) => \{[\s\S]*tx\.reportSchedule\.updateMany[\s\S]*writeMonthlyReport\(tx[\s\S]*deliverInDashboard\(tx/);
assert.match(scheduled, /nextRunAt: nextMonthlyRun\(dueAt\)/, "a delayed schedule catches up one due month at a time");
assert.match(scheduled, /catch \{[\s\S]*data: \{ updatedAt: now \}/, "failure changes retry order and preserves the due month");
assert.doesNotMatch(runner, /sendEmail|resend|nodemailer|fetch\(/i, "the automatic report sends no email");
const cron = readFileSync("src/app/api/cron/monthly-reports/route.ts", "utf8");
assert.ok(cron.indexOf("cronAuthorized(") < cron.indexOf("runDueMonthlySchedules("), "the cron route checks the secret first");
assert.match(readFileSync(".github/workflows/production-scheduler.yml", "utf8"), /run-production-scheduler\.mjs/);
assert.match(readFileSync("scripts/ops/run-production-scheduler.mjs", "utf8"), /\/api\/cron\/monthly-reports/);
const schedulerProbe = `
globalThis.fetch = async (url, options) => {
  if (url.endsWith("/scheduler-claim")) {
    const mode = process.env.CLAIM_MODE;
    if (mode === "missing") return new Response(null, { status: 404 });
    if (mode === "wrong-release") return new Response(null, { status: 409 });
    if (mode === "unavailable") return new Response(null, { status: 503 });
    return Response.json({
      ok: true,
      runRegular: mode === "granted",
      runHourly: mode === "hourly-only" || (mode === "granted" && options.headers["x-takatak-scheduler-scope"] === "hourly"),
    });
  }
  return Response.json({
    ok: true,
    schedulerRecorded: url.endsWith("/monthly-reports") ||
      (url.endsWith("/growth-reviews-sync") && process.env.REVIEW_RESULT_RECORDED === "1"),
  });
};`;
for (const [scope, claimMode, native, reviewsRecorded, expectedExit, workerCount] of [
  ["hourly", "granted", false, "1", 0, 5],
  ["hourly", "granted", true, "0", 1, 5],
  ["regular", "granted", false, "0", 0, 3],
  ["hourly", "hourly-only", false, "1", 0, 2],
  ["hourly", "occupied", false, "1", 0, 0],
  ["hourly", "wrong-release", true, "1", 0, 0],
  ["hourly", "missing", true, "1", 0, 0],
  ["hourly", "missing", false, "1", 0, 5],
  ["hourly", "unavailable", false, "1", 1, 0],
] as const) {
  const tick = spawnSync(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(schedulerProbe)}`,
    "scripts/ops/run-production-scheduler.mjs", scope, ...(native ? ["--require-serving-release"] : [])], {
    encoding: "utf8", timeout: 5000,
    env: {
      NODE_ENV: "development", CRON_SECRET: "local-verification", CLAIM_MODE: claimMode,
      GITHUB_EVENT_NAME: native ? "" : "schedule", TAKATAK_SCHEDULER_SOURCE: native ? "host_schedule" : "",
      REVIEW_RESULT_RECORDED: reviewsRecorded, SOURCE_COMMIT: "a".repeat(40),
    },
  });
  assert.equal(tick.status, expectedExit, `${scope}: ${tick.error?.message ?? tick.stderr}`);
  assert.equal(tick.stdout.match(/ -> HTTP 200/g)?.length ?? 0, workerCount, `${scope}, ${claimMode}`);
  if (reviewsRecorded === "0" && scope === "hourly") {
    assert.match(tick.stderr, /growth-reviews-sync did not record a dashboard entry/);
    assert.match(tick.stdout, /monthly-reports -> HTTP 200/);
  }
}
assert.deepEqual(nextContainerSchedulerTick(Date.parse("2026-12-02T23:52:05Z")), {
  at: Date.parse("2026-12-03T00:07:05Z"), scope: "hourly",
});
assert.deepEqual(nextContainerSchedulerTick(Date.parse("2026-12-03T00:07:05Z")), {
  at: Date.parse("2026-12-03T00:22:05Z"), scope: "regular",
});

// Dashboard GETs must never run the monthly report worker. The authorized
// cron owns catch-up; explicit actions remain separately permission-gated.
const reportsOverviewPage = readFileSync("src/app/dashboard/reports/page.tsx", "utf8");
const reportsSchedulesPage = readFileSync("src/app/dashboard/reports/schedules/page.tsx", "utf8");
for (const readPage of [reportsOverviewPage, reportsSchedulesPage]) {
  assert.doesNotMatch(readPage, /runDueMonthlySchedules|@\/lib\/reports\/build-monthly/, "report page rendering cannot trigger the monthly worker");
}
assert.match(reportsOverviewPage, /getReportsOverviewData\(access\)/);
assert.match(reportsSchedulesPage, /requireWorkspacePermission\("view_reports"/);
assert.match(reportsSchedulesPage, /where: \{ clientId, businessBrandId: null/);
assert.match(reportsSchedulesPage, /\.catch\(\(\) => \(\{ available: false as const, schedule: null \}\)\)/);
assert.ok(reportsSchedulesPage.indexOf("if (!read.available)") < reportsSchedulesPage.indexOf("const on ="), "failed reads are displayed before deriving Off");
assert.ok(reportsSchedulesPage.indexOf("if (!read.available)") < reportsSchedulesPage.indexOf("<form action={setMonthlySchedule}>"), "failed reads cannot show a schedule mutation form");
assert.match(reportsSchedulesPage, /data\.source === "database" \? <p[^>]*>\{say\("Aucun rapport planifié/, "only a successful empty read may say no reports are scheduled");


// Exercise the actual pure overview assembler across every section-source
// combination. Empty successful queries are 0; unavailable queries are null.
const reportSources = ["database", "mock", "unavailable"] as const;
const sampleDraft: ReportDraftSummary = {
  id: "fixture-draft", title: "Draft", type: "monthly", status: "draft",
  clientName: null, brandName: null, periodStart: null, periodEnd: null,
  summaryPreview: null, sectionCount: 0, metricCount: 0,
};
const sampleReady = { ...sampleDraft, id: "fixture-ready", status: "ready" };
const sampleTemplate: ReportTemplateSummary = {
  id: "fixture-template", name: "Template", description: null, type: "monthly",
  status: "active", defaultPeriod: null, sectionsPlan: [],
};
const sampleMetric: ReportMetricSummary = {
  id: "fixture-metric", key: "visits", label: "Visits", value: "0", unit: null,
  source: "internal", createdAt: "2026-12-01",
};
const sampleSchedule: ReportScheduleSummary = {
  id: "fixture-schedule", name: "Schedule", frequency: "monthly", status: "active_internal",
  clientName: null, brandName: null, templateName: null, nextRunAt: null, lastRunAt: null, note: null,
};
const reportMeta = (source: ReportingDataSource) => ({ source, sourceLabel: "fixture" });
let overviewCombinations = 0;
for (const t of reportSources) for (const d of reportSources) for (const m of reportSources) for (const s of reportSources) {
  const overview = assembleReportsOverview(
    { ...reportMeta(t), templates: [sampleTemplate] },
    { ...reportMeta(d), drafts: [sampleDraft, sampleReady] },
    { ...reportMeta(m), metrics: [sampleMetric] },
    { ...reportMeta(s), schedules: [sampleSchedule] },
  );
  const expectedSource = t === d && d === m && m === s ? t : "unavailable";
  assert.equal(overview.source, expectedSource);
  assert.deepEqual(overview.sectionSources, { templates: t, drafts: d, metrics: m, schedules: s });
  assert.deepEqual(overview.kpis, {
    reports: d === "unavailable" ? null : 2,
    templates: t === "unavailable" ? null : 1,
    draftReports: d === "unavailable" ? null : 1,
    readyReports: d === "unavailable" ? null : 1,
    scheduledReports: s === "unavailable" ? null : 1,
  });
  assert.equal(overview.templates.length, t === "unavailable" ? 0 : 1);
  assert.equal(overview.drafts.length, d === "unavailable" ? 0 : 2);
  assert.equal(overview.metrics.length, m === "unavailable" ? 0 : 1);
  assert.equal(overview.schedules.length, s === "unavailable" ? 0 : 1);
  overviewCombinations += 1;
}
assert.equal(overviewCombinations, 81);
const databaseMeta = reportMeta("database");
const emptyOverview = assembleReportsOverview(
  { ...databaseMeta, templates: [] }, { ...databaseMeta, drafts: [] },
  { ...databaseMeta, metrics: [] }, { ...databaseMeta, schedules: [] },
);
assert.deepEqual(emptyOverview.kpis, { reports: 0, templates: 0, draftReports: 0, readyReports: 0, scheduledReports: 0 });
assert.match(reportsOverviewPage, /data\.sectionSources\.drafts === "database"/);
assert.match(reportsOverviewPage, /canDeliver=\{canWriteReports && canExport\}/);
assert.match(reportsOverviewPage, /data\.sectionSources\.metrics !== "unavailable"/);
assert.match(readFileSync("src/lib/reports/reporting-data.ts", "utf8"), /return assembleReportsOverview\(templates, drafts, metrics, schedules\)/);
assert.match(readFileSync("src/components/reports/report-kpi-card.tsx", "utf8"), /value \?\? "—"/);
assert.doesNotMatch(reportsOverviewPage, /Report delivered in the dashboard\. No email was sent|This report is already delivered in the dashboard/);
console.log("report overview: 81 source combinations + successful empty DB + UI source guards passed");

const scheduleAction = readFileSync("src/app/dashboard/reports/schedules/actions.ts", "utf8");
assert.match(scheduleAction, /const clientId = access\.activeClientId/);
assert.match(scheduleAction, /hasEffectivePermission\(access, "create_content"\)/);
assert.doesNotMatch(readFileSync("src/lib/dashboard/dashboard-config.ts", "utf8"), /"\/dashboard\/reports\/schedules",\n/, "scheduled reports are no longer staff-only");

const metricsPage = readFileSync("src/app/dashboard/reports/metrics/page.tsx", "utf8");
assert.match(metricsPage, /clientId: access\.activeClientId/, "metrics are read for the active workspace only");
assert.doesNotMatch(metricsPage, /foundation-only|Foundation"|Phase \d/);
assert.doesNotMatch(readFileSync("src/lib/dashboard/dashboard-config.ts", "utf8"), /"\/dashboard\/reports\/metrics",\n/, "report metrics are no longer staff-only");

console.log("report builder: ok (months, plan, empty month, action guards, automatic monthly schedule)");
