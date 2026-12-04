import type { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";

import { getSessionUser } from "@/lib/auth/supabase-server";
import { getPrisma } from "@/lib/db/prisma";
import { jsonResponse } from "@/lib/security/api-response";
import { readJsonBody } from "@/lib/security/write-request";
import { readWebsiteLeadsConfig } from "@/lib/website-leads/config";
import { cleanProjectDetails, findPaidLeadByReference } from "@/lib/website-leads/project-details";
import { allowRequest, hashRequestSource } from "@/lib/website-leads/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** After payment: the signed-in buyer sends project details for their paid order. */
export async function POST(request: NextRequest) {
  const config = readWebsiteLeadsConfig();
  if (!config.enabled) return jsonResponse({ ok: false, code: "not_enabled" }, 503);
  const body = await readJsonBody(request, 16_384);
  if (!body.ok) return jsonResponse({ ok: false, code: "invalid_request" }, body.status);
  if (!allowRequest(hashRequestSource(request.headers))) return jsonResponse({ ok: false, code: "rate_limited" }, 429);

  const user = await getSessionUser().catch(() => null);
  if (!user) return jsonResponse({ ok: false, code: "unauthorized" }, 401);

  const cleaned = cleanProjectDetails(body.body);
  if (!cleaned.ok) return jsonResponse({ ok: false, code: "invalid_fields", fieldErrors: cleaned.fieldErrors }, 400);

  const prisma = getPrisma();
  if (!prisma) return jsonResponse({ ok: false, code: "unavailable" }, 503);

  const candidates = await prisma.lead.findMany({
    where: { clientId: config.clientId, metadata: { path: ["authUserId"], equals: user.id } },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, clientId: true, metadata: true },
  });
  const lead = findPaidLeadByReference(candidates, cleaned.reference);
  if (!lead) return jsonResponse({ ok: false, code: "not_found" }, 404);

  await prisma.$transaction(async (tx) => {
    await tx.lead.update({
      where: { id: lead.id },
      data: { metadata: { ...(lead.metadata as Record<string, unknown>), projectDetails: { ...cleaned.details, receivedAt: new Date().toISOString() } } as Prisma.InputJsonValue },
    });
    await tx.notification.create({
      data: {
        clientId: lead.clientId,
        type: "system",
        title: "Project details received — paid order",
        message: `Ref ${cleaned.reference} · the buyer sent the project details`,
        relatedEntityType: "lead",
        relatedEntityId: lead.id,
      },
    });
  });
  return jsonResponse({ ok: true }, 200);
}
