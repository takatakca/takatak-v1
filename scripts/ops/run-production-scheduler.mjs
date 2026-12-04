// Production scheduler entry point for GitHub Actions and operator-managed cron.
import { randomUUID } from "node:crypto";

const origin = "https://takatak.ca";
const scope = process.argv[2];
const secret = process.env.CRON_SECRET;

if (scope !== "regular" && scope !== "hourly") {
  console.error("Usage: node scripts/ops/run-production-scheduler.mjs regular|hourly");
  process.exit(1);
}
if (!secret?.trim()) {
  console.error("Set CRON_SECRET to the value configured in TAKATAK production.");
  process.exit(1);
}

const routes = [
  "/api/cron/social-sync-jobs",
  "/api/cron/growth-agents",
  "/api/cron/studio-agent",
];
const hourlyRoutes = ["/api/cron/growth-reviews-sync", "/api/cron/monthly-reports"];
if (scope === "hourly") routes.push(...hourlyRoutes);

const source = process.env.GITHUB_EVENT_NAME === "schedule"
  ? "github_schedule"
  : process.env.TAKATAK_SCHEDULER_SOURCE === "host_schedule" ? "host_schedule" : "manual";
const runId = randomUUID();
if (scope === "hourly") console.log(`Hourly scheduler run ${runId} (${source}).`);

for (const route of routes) {
  try {
    const tracked = hourlyRoutes.includes(route);
    const headers = { Authorization: `Bearer ${secret}` };
    if (tracked) {
      headers["x-takatak-scheduler-run"] = runId;
      headers["x-takatak-scheduler-source"] = source;
    }
    const response = await fetch(origin + route, {
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(80_000),
    });
    console.log(`${route} -> HTTP ${response.status}`);
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      process.exitCode = 1;
      continue;
    }
    const result = await response.json().catch(() => null);
    if (result?.ok !== true) {
      console.error(`${route} did not confirm completion.`);
      process.exitCode = 1;
      continue;
    }
    if (tracked && result.schedulerRecorded !== true) {
      console.error(`${route} did not record a dashboard entry for run ${runId}.`);
      process.exitCode = 1;
    }
    if (result.state === "disabled") {
      console.log(`${route} worker disabled.`);
    }
    if (result.failed > 0 || result.competitors?.failed > 0 ||
        result.publications?.failed > 0 || result.publications?.uncertain > 0 || result.publications?.blocked > 0 ||
        result.state === "needs_attention" || result.leases?.blocked > 0 ||
        (Array.isArray(result.native) && result.native.some((entry) => typeof entry?.outcome === "string" && entry.outcome.startsWith("failed:")))) {
      console.error(`${route} reported work that needs attention.`);
      process.exitCode = 1;
    }
  } catch {
    console.error(`${route} could not be reached.`);
    process.exitCode = 1;
  }
}
