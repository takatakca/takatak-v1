import { NextRequest, NextResponse } from "next/server";

import { getPrisma } from "@/lib/db/prisma";
import { cronAuthorized } from "@/lib/growth/cron-auth";
import { syncGoogleReviews } from "@/lib/integrations/google-business/service";
import { recordHourlySchedulerResult } from "@/lib/ops/hourly-scheduler-activity";
import { jsonResponse } from "@/lib/security/api-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Hourly: imports new Google reviews for connected clients. Least recently
 * attempted first; every attempt (success or failure) moves the connection to
 * the back, so failing connections cannot starve healthy ones.
 */
async function handle(request: NextRequest): Promise<NextResponse> {
  if (!cronAuthorized(request.headers)) return jsonResponse({ ok: false, message: "Unauthorized cron request." }, 401);
  const prisma = getPrisma();
  if (!prisma) return jsonResponse({ ok: false, message: "Database unavailable." }, 503);
  const started = Date.now();
  let imported = 0;
  let failed = 0;
  try {
    const connections = await prisma.googleBusinessConnection.findMany({
      where: { status: { in: ["active", "error"] } },
      orderBy: [{ updatedAt: "asc" }],
      take: 25,
      select: { clientId: true },
    });
    for (const c of connections) {
      if (Date.now() - started > 50_000) break;
      let ok = false;
      try {
        const result = await syncGoogleReviews(c.clientId);
        imported += result.imported;
        ok = result.ok;
      } catch {
        ok = false;
      }
      if (!ok) {
        failed += 1;
        await prisma.googleBusinessConnection.updateMany({ where: { clientId: c.clientId }, data: { updatedAt: new Date() } }).catch(() => undefined);
      }
    }
    const schedulerRecorded = await recordHourlySchedulerResult(prisma, request.headers, {
      task: "growth-reviews-sync", status: 200, completed: imported, failed,
    });
    return jsonResponse({ ok: true, connections: connections.length, imported, failed, schedulerRecorded }, 200);
  } catch {
    console.error("[cron:growth-reviews-sync] failed");
    await recordHourlySchedulerResult(prisma, request.headers, {
      task: "growth-reviews-sync", status: 500, completed: imported, failed,
    });
    return jsonResponse({ ok: false, message: "Google review sync failed." }, 500);
  }
}

export const GET = handle;
export const POST = handle;
