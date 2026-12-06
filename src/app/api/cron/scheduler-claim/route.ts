import { getPrisma } from "@/lib/db/prisma";
import { cronAuthorized } from "@/lib/growth/cron-auth";
import { claimProductionSchedulerSlots } from "@/lib/ops/production-scheduler-claim";
import { jsonResponse } from "@/lib/security/api-response";
import { isUuid } from "@/lib/validation/common";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!process.env.CRON_SECRET?.trim() || !cronAuthorized(request.headers)) {
    return jsonResponse({ ok: false }, 401);
  }
  const scope = request.headers.get("x-takatak-scheduler-scope");
  const source = request.headers.get("x-takatak-scheduler-source");
  const runId = request.headers.get("x-takatak-scheduler-run");
  if ((scope !== "hourly" && scope !== "regular") ||
      (source !== "github_schedule" && source !== "host_schedule") || !runId || !isUuid(runId)) {
    return jsonResponse({ ok: false }, 400);
  }
  const expectedRelease = request.headers.get("x-takatak-scheduler-release");
  if (expectedRelease !== null && (!/^[a-f0-9]{40}$/.test(expectedRelease) ||
      expectedRelease !== process.env.SOURCE_COMMIT?.trim().toLowerCase())) {
    return jsonResponse({ ok: false, reason: "release_not_serving" }, 409);
  }

  const prisma = getPrisma();
  if (!prisma) return jsonResponse({ ok: false }, 503);
  try {
    const granted = await claimProductionSchedulerSlots(prisma, { scope, source, runId, now: new Date() });
    return jsonResponse({ ok: true, ...granted }, 200);
  } catch {
    console.error("[production-scheduler] Could not reserve scheduled work.");
    return jsonResponse({ ok: false }, 503);
  }
}
