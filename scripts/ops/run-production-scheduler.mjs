// Production scheduler entry point for GitHub Actions and operator-managed cron.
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
if (scope === "hourly") routes.push("/api/cron/growth-reviews-sync", "/api/cron/monthly-reports");

for (const route of routes) {
  try {
    const response = await fetch(origin + route, {
      headers: { Authorization: `Bearer ${secret}` },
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
