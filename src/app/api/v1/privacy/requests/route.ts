import type { NextRequest } from "next/server";

import { getServerAccessContext } from "@/lib/security/access-context";
import type { TenantAccess } from "@/lib/security/tenant-access";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { getPrisma } from "@/lib/db/prisma";
import { jsonResponse } from "@/lib/security/api-response";
import { isTrustedRequestOrigin, readJsonBody } from "@/lib/auth/trusted-origin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(access: TenantAccess): access is Extract<TenantAccess, { mode: "client_scoped" }> {
  return access.mode === "client_scoped" &&
    hasEffectivePermission(access, "view_dashboard") &&
    hasEffectivePermission(access, "manage_integrations");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function GET() {
  const { access } = await getServerAccessContext();
  if (!authorized(access)) return jsonResponse({ ok: false, code: "forbidden" }, 403);
  const prisma = getPrisma();
  if (!prisma) return jsonResponse({ ok: false, code: "unavailable" }, 503);

  const requests = await prisma.r2FPrivacyRequest.findMany({
    where: {
      clientId: access.activeClientId,
      action: { in: ["access", "rectification", "deletion"] },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { events: { orderBy: { createdAt: "asc" } } },
  });
  return jsonResponse({ ok: true, requests }, 200);
}

export async function PATCH(request: NextRequest) {
  const { access } = await getServerAccessContext();
  if (!authorized(access)) return jsonResponse({ ok: false, code: "forbidden" }, 403);
  if (!isTrustedRequestOrigin(request)) return jsonResponse({ ok: false, code: "untrusted_origin" }, 403);
  let body: unknown;
  try {
    body = await readJsonBody(request, 8_000);
  } catch (error) {
    const code = error instanceof Error ? error.message : "INVALID_REQUEST_BODY";
    return jsonResponse({ ok: false, code: code === "REQUEST_TOO_LARGE" ? "payload_too_large" : "invalid_request" }, code === "REQUEST_TOO_LARGE" ? 413 : 400);
  }
  if (!isRecord(body)) return jsonResponse({ ok: false, code: "invalid_request" }, 400);

  const requestId = typeof body["requestId"] === "string" ? body.requestId : "";
  const statusValue = body["status"];
  const note = typeof body["note"] === "string" ? body.note.trim().slice(0, 1000) : "";
  const completionConfirmed = body["completionConfirmed"] === true;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId) ||
      (statusValue !== "processing" && statusValue !== "fulfilled" && statusValue !== "rejected") ||
      note.length < 10) {
    return jsonResponse({ ok: false, code: "invalid_fields" }, 400);
  }
  const status = statusValue;
  if (status === "fulfilled" && (!completionConfirmed || note.length < 30)) {
    return jsonResponse({ ok: false, code: "completion_confirmation_required" }, 400);
  }

  const prisma = getPrisma();
  if (!prisma) return jsonResponse({ ok: false, code: "unavailable" }, 503);
  const current = await prisma.r2FPrivacyRequest.findFirst({
    where: {
      id: requestId,
      clientId: access.activeClientId,
      action: { in: ["access", "rectification", "deletion"] },
    },
    select: { id: true, reference: true, status: true },
  });
  if (!current) return jsonResponse({ ok: false, code: "not_found" }, 404);
  if (current.status === "fulfilled" || current.status === "rejected") {
    return jsonResponse({ ok: false, code: "request_already_closed" }, 409);
  }

  const now = new Date();
  try {
    await prisma.$transaction(async (tx) => {
      await tx.r2FPrivacyRequest.update({
        where: { id: current.id },
        data: {
          status,
          completedAt: status === "fulfilled" || status === "rejected" ? now : null,
        },
      });
      await tx.r2FPrivacyRequestEvent.create({
        data: {
          requestId: current.id,
          clientId: access.activeClientId,
          eventType: "STAFF_STATUS_CHANGED",
          metadata: { from: current.status, to: status, note, actorProfileId: access.profileId },
        },
      });
      await tx.auditLog.create({
        data: {
          profileId: access.profileId,
          clientId: access.activeClientId,
          action: "r2f_privacy_request_status_changed",
          entityType: "R2FPrivacyRequest",
          entityId: current.id,
          metadata: { reference: current.reference, from: current.status, to: status },
        },
      });
      await tx.notification.create({
        data: {
          clientId: access.activeClientId,
          type: "system",
          title: "R2F privacy request updated",
          message: (current.reference + " · " + status).slice(0, 500),
          relatedEntityType: "r2f_privacy_request",
          relatedEntityId: current.id,
        },
      });
    });
  } catch {
    return jsonResponse({ ok: false, code: "update_failed" }, 503);
  }
  return jsonResponse({ ok: true, reference: current.reference, status }, 200);
}
