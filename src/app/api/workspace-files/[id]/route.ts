import { NextResponse } from "next/server";

import { getPrisma } from "@/lib/db/prisma";
import { handleApiError, jsonResponse } from "@/lib/security/api-response";
import { businessBrandIdFilter, loadBrandRestriction } from "@/lib/security/member-brand-access";
import { requireWorkspaceApiPermission } from "@/lib/security/workspace-api";
import { isUuid } from "@/lib/validation/common";
import { privateWorkspaceFileStorage } from "@/lib/workspace-files/storage";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireWorkspaceApiPermission("view_dashboard");
  if (!gate.ok) return gate.response;
  const { id } = await params;
  if (!isUuid(id)) return jsonResponse({ ok: false, code: "not_found" }, 404);

  const prisma = getPrisma();
  if (!prisma) return jsonResponse({ ok: false, code: "unavailable" }, 503);
  try {
    const restriction = await loadBrandRestriction(gate.access);
    const file = await prisma.workspaceFile.findFirst({
      where: { id, clientId: gate.access.activeClientId, ...businessBrandIdFilter(restriction) },
      select: { storageBucket: true, storagePath: true, originalName: true, businessBrandId: true, sizeBytes: true },
    });
    if (!file) return jsonResponse({ ok: false, code: "not_found" }, 404);
    const storage = await privateWorkspaceFileStorage(file.storageBucket);
    if (!storage) return jsonResponse({ ok: false, code: "unavailable" }, 503);

    const result = await storage.createSignedUrl(file.storagePath, 60, { download: file.originalName });
    if (!result.data?.signedUrl) return jsonResponse({ ok: false, code: "unavailable" }, 503);
    await prisma.auditLog.create({ data: {
      clientId: gate.access.activeClientId, profileId: gate.access.profileId,
      action: "workspace_file.download_signed",
      entityType: "workspace_brand_file", entityId: id,
      metadata: { businessBrandId: file.businessBrandId, sizeBytes: file.sizeBytes, signedUrlTtlSeconds: 60 },
    }});
    const response = NextResponse.redirect(result.data.signedUrl, 302);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  } catch (error) {
    return handleApiError("workspace-file-download", error, "The file could not be downloaded.");
  }
}
