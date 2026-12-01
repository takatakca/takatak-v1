import type { NextRequest } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { isLeadId } from "@/lib/leads/lead-id";
import { handleApiError, jsonResponse } from "@/lib/security/api-response";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";
import { requireWorkspaceApiPermission } from "@/lib/security/workspace-api";
import { hasValidWriteOrigin } from "@/lib/security/write-request";
import { leadAttachmentStorage } from "@/lib/website-leads/attachment-storage";
import { MAX_ATTACHMENT_BYTES, recordLeadAttachment, type AttachmentRefusal } from "@/lib/website-leads/attachments";
import { readWebsiteLeadsConfig } from "@/lib/website-leads/config";

export const runtime = "nodejs";

const MAX_REQUEST_BYTES = MAX_ATTACHMENT_BYTES + 64 * 1024;

const REFUSAL_STATUS: Record<AttachmentRefusal, number> = {
  empty: 400,
  too_large: 413,
  unsupported_type: 415,
  content_mismatch: 415,
  lead_not_found: 404,
  too_many_files: 409,
  lead_quota_exceeded: 413,
  storage_failed: 503,
  infected: 422,
};

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireWorkspaceApiPermission("edit_content");
  if (!gate.ok) return gate.response;

  if (!hasValidWriteOrigin(request)) return jsonResponse({ ok: false, code: "forbidden" }, 403);
  const { id } = await params;
  if (!isLeadId(id)) return jsonResponse({ ok: false, code: "lead_not_found" }, 404);
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("multipart/form-data")) {
    return jsonResponse({ ok: false, code: "unsupported_type" }, 415);
  }
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (!Number.isFinite(declared) || declared <= 0 || declared > MAX_REQUEST_BYTES) {
    return jsonResponse({ ok: false, code: "too_large" }, 413);
  }

  const config = readWebsiteLeadsConfig();
  if (!config.enabled || !config.uploads) return jsonResponse({ ok: false, code: "unavailable" }, 503);
  const prisma = getPrisma();
  const storage = leadAttachmentStorage(config.uploads.bucket);
  if (!prisma || !storage) return jsonResponse({ ok: false, code: "unavailable" }, 503);

  try {
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return jsonResponse({ ok: false, code: "file_required" }, 400);
    if (file.size > MAX_ATTACHMENT_BYTES) return jsonResponse({ ok: false, code: "too_large" }, 413);
    const result = await recordLeadAttachment(prisma, storage, {
      clientId: gate.access.activeClientId,
      leadId: id,
      brandRestriction: await loadBrandRestriction(gate.access),
      fileName: file.name,
      bytes: new Uint8Array(await file.arrayBuffer()),
    });
    if (!result.ok) return jsonResponse({ ok: false, code: result.reason }, REFUSAL_STATUS[result.reason]);
    return jsonResponse({ ok: true, id: result.id }, 201);
  } catch (error) {
    return handleApiError("lead-attachment-upload", error, "The file could not be uploaded.");
  }
}
