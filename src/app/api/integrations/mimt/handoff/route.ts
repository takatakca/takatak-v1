import type { NextRequest } from "next/server";

import { getSessionUser } from "@/lib/auth/supabase-server";
import { announceMimtActivation, readMimtHandoffConfig, type MimtPlanHint } from "@/lib/integrations/mimt/handoff";
import { jsonResponse } from "@/lib/security/api-response";
import { resolveTenantAccess } from "@/lib/security/tenant-access";
import { hasValidWriteOrigin, readJsonBody } from "@/lib/security/write-request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PLANS = ["free", "lock", "premium", "business", "business_pro"];

/**
 * The signed-in TAKATAK user asks TAKATAK to announce their account to MIMT.
 * The answer is a one-time handoff id the person redeems after signing in to MIMT.
 */
export async function POST(request: NextRequest) {
  if (!hasValidWriteOrigin(request)) return jsonResponse({ ok: false, code: "bad_origin" }, 403);
  const config = readMimtHandoffConfig();
  if (!config) return jsonResponse({ ok: false, code: "not_enabled" }, 503);

  const user = await getSessionUser().catch(() => null);
  if (!user) return jsonResponse({ ok: false, code: "unauthorized" }, 401);

  const body = await readJsonBody(request, 2_048);
  const raw = body.ok && body.body && typeof body.body === "object" ? (body.body as Record<string, unknown>) : {};
  const planHint = typeof raw.plan === "string" && PLANS.includes(raw.plan) ? (raw.plan as MimtPlanHint) : null;

  const access = await resolveTenantAccess();
  if (access.mode !== "client_scoped") return jsonResponse({ ok: false, code: "workspace_required" }, 409);

  const result = await announceMimtActivation(config, {
    globalUserId: user.id,
    workspaceId: access.activeClientId,
    planHint,
    locale: raw.lang === "en" ? "en-CA" : "fr-CA",
  });
  if (!result.ok) {
    return jsonResponse({ ok: false, code: result.reason }, result.reason === "unreachable" ? 503 : 502);
  }
  return jsonResponse({ ok: true, handoffId: result.handoffId, expiresAt: result.expiresAt }, 200);
}
