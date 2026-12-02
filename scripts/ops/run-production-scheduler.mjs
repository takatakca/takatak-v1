// Production scheduler entry point for the container, GitHub Actions and operator cron.
import { randomUUID } from "node:crypto";

const origin = "https://takatak.ca";
const scope = process.argv[2];
const requireClaim = process.argv[3] === "--require-serving-release";
const release = process.env.SOURCE_COMMIT?.trim().toLowerCase() ?? "";
const secret = process.env.CRON_SECRET?.trim();

if (scope !== "regular" && scope !== "hourly") {
  console.error("Usage: node scripts/ops/run-production-scheduler.mjs regular|hourly");
  process.exit(1);
}
if (!secret) {
  console.error("Set CRON_SECRET to the value configured in TAKATAK production.");
  process.exit(1);
}

const regularRoutes = [
  "/api/cron/social-sync-jobs",
  "/api/cron/growth-agents",
  "/api/cron/studio-agent",
];
const hourlyRoutes = ["/api/cron/growth-reviews-sync", "/api/cron/monthly-reports"];

const source = process.env.GITHUB_EVENT_NAME === "schedule"
  ? "github_schedule"
  : process.env.TAKATAK_SCHEDULER_SOURCE === "host_schedule" ? "host_schedule" : "manual";
const runId = randomUUID();
const headers = {
  Authorization: `Bearer ${secret}`,
  "x-takatak-scheduler-run": runId,
  "x-takatak-scheduler-source": source,
};
let runRegular = true;
let runHourly = scope === "hourly";

if (requireClaim && (source !== "host_schedule" || !/^[a-f0-9]{40}$/.test(release))) {
  console.error("The container scheduler requires a valid production revision.");
  process.exit(1);
}

if (source !== "manual") {
  try {
    const response = await fetch(`${origin}/api/cron/scheduler-claim`, {
      method: "POST",
      headers: { ...headers, "x-takatak-scheduler-scope": scope, ...(requireClaim ? { "x-takatak-scheduler-release": release } : {}) },
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    if (response.status === 404 || (requireClaim && response.status === 409)) {
      await response.body?.cancel().catch(() => {});
      if (requireClaim) {
        console.log("Scheduler is waiting for its production revision to be served.");
        process.exit(0);
      }
      console.log("Slot reservations are not deployed. Using existing production routes.");
    } else {
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.ok !== true || typeof result.runRegular !== "boolean" ||
          typeof result.runHourly !== "boolean" || (scope === "regular" && result.runHourly)) {
        throw new Error(`HTTP ${response.status}`);
      }
      runRegular = result.runRegular;
      runHourly = result.runHourly;
    }
  } catch (error) {
    const reason = error instanceof Error && /^HTTP \d{3}$/.test(error.message) ? error.message : "no valid response";
    console.error(`Could not reserve scheduled work (${reason}).`);
    process.exit(1);
  }
}

const routes = [...(runRegular ? regularRoutes : []), ...(runHourly ? hourlyRoutes : [])];
if (!routes.length) console.log("Scheduled work was already reserved by another trigger.");
if (runHourly) console.log(`Hourly scheduler run ${runId} (${source}).`);

for (const route of routes) {
  try {
    const tracked = hourlyRoutes.includes(route);
    const response = await fetch(origin + route, {
      headers: tracked ? headers : { Authorization: headers.Authorization },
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
