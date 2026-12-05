import { createHash, randomUUID } from "node:crypto";

import type { NextRequest } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { handleApiError, jsonResponse } from "@/lib/security/api-response";
import { canAccessBrand } from "@/lib/security/member-brand-access";
import { requireWorkspaceApiPermission } from "@/lib/security/workspace-api";
import { hasValidWriteOrigin } from "@/lib/security/write-request";
import { isUuid } from "@/lib/validation/common";
import { MAX_ATTACHMENT_BYTES, checkAttachment } from "@/lib/website-leads/attachments";
import { scanForMalware } from "@/lib/website-leads/malware-scan";
import { privateWorkspaceFileStorage, workspaceFilesBucket } from "@/lib/workspace-files/storage";
import { MAX_WORKSPACE_BRAND_BYTES, MAX_WORKSPACE_BRAND_FILES, workspaceFileStoragePath } from "@/lib/workspace-files/policy";

export const runtime = "nodejs";

async function readUpload(request: NextRequest): Promise<Uint8Array | null> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Buffer[] = [];
  let received = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks, received);
      received += value.byteLength;
      if (received > MAX_ATTACHMENT_BYTES) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
}

function uploadName(request: NextRequest): string {
  try {
    return decodeURIComponent(request.headers.get("x-file-name") ?? "");
  } catch {
    return "";
  }
}

export async function POST(request: NextRequest) {
  const gate = await requireWorkspaceApiPermission("edit_content");
  if (!gate.ok) return gate.response;
  if (!hasValidWriteOrigin(request)) return jsonResponse({ ok: false, code: "forbidden" }, 403);

  const clientId = gate.access.activeClientId;
  const businessBrandId = request.headers.get("x-brand-id") ?? "";
  const folderId = request.headers.get("x-folder-id") || null;
  if (!isUuid(businessBrandId) || (folderId && !isUuid(folderId))) {
    return jsonResponse({ ok: false, code: "invalid_location" }, 400);
  }
  if (!await canAccessBrand(gate.access, businessBrandId)) {
    return jsonResponse({ ok: false, code: "not_found" }, 404);
  }

  const fileName = uploadName(request);
  if (!fileName || fileName.length > 500) return jsonResponse({ ok: false, code: "invalid_name" }, 400);
  if (!request.body) return jsonResponse({ ok: false, code: "empty" }, 400);
  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > MAX_ATTACHMENT_BYTES)) {
    return jsonResponse({ ok: false, code: "too_large" }, 413);
  }

  const prisma = getPrisma();
  if (!prisma) return jsonResponse({ ok: false, code: "unavailable" }, 503);
  const scope = { clientId, businessBrandId };
  try {
    const brand = await prisma.businessBrand.findUnique({
      where: { id_clientId: { id: businessBrandId, clientId } },
      select: { id: true },
    });
    if (!brand) return jsonResponse({ ok: false, code: "not_found" }, 404);
    const folder = folderId ? await prisma.workspaceFileFolder.findUnique({
      where: { id_clientId_businessBrandId: { id: folderId, ...scope } },
      select: { id: true },
    }) : null;
    if (folderId && !folder) return jsonResponse({ ok: false, code: "not_found" }, 404);

    const bytes = await readUpload(request).catch(() => undefined);
    if (bytes === undefined) return jsonResponse({ ok: false, code: "invalid_upload" }, 400);
    if (!bytes) return jsonResponse({ ok: false, code: "too_large" }, 413);
    const check = checkAttachment(fileName, bytes);
    if (!check.ok) {
      const status = check.reason === "empty" ? 400 : check.reason === "too_large" ? 413 : 415;
      return jsonResponse({ ok: false, code: check.reason }, status);
    }
    if (scanForMalware(bytes) === "infected") {
      return jsonResponse({ ok: false, code: "blocked_file" }, 422);
    }

    const bucket = workspaceFilesBucket();
    const storage = await privateWorkspaceFileStorage(bucket);
    if (!storage) return jsonResponse({ ok: false, code: "unavailable" }, 503);
    const id = randomUUID();
    const path = workspaceFileStoragePath({ clientId, businessBrandId, fileId: id, extension: check.extension });
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const uploaded = await storage.upload(path, bytes, { contentType: check.mime, cacheControl: "0", upsert: false });
    if (uploaded.error) return jsonResponse({ ok: false, code: "unavailable" }, 503);

    try {
      const recorded = await prisma.$transaction(async (tx) => {
        // Serialize the quota check and insertion for uploads in the same brand.
        const rows = await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM business_brands
          WHERE "clientId" = ${clientId}::uuid AND id = ${businessBrandId}::uuid
          FOR UPDATE
        `;
        if (!rows.length) return "not_found";
        const total = await tx.workspaceFile.aggregate({
          where: scope,
          _count: true,
          _sum: { sizeBytes: true },
        });
        if (total._count >= MAX_WORKSPACE_BRAND_FILES || (total._sum.sizeBytes ?? 0) + bytes.length > MAX_WORKSPACE_BRAND_BYTES) {
          return "quota_reached";
        }
        await tx.workspaceFile.create({
          data: {
            id, ...scope, folderId, storageBucket: bucket, storagePath: path,
            originalName: check.safeName, mimeType: check.mime, sizeBytes: bytes.length,
            sha256, uploadedByProfileId: gate.access.profileId,
          },
        });
        await tx.auditLog.create({ data: {
          clientId, profileId: gate.access.profileId,
          action: "workspace_file.uploaded",
          entityType: "workspace_brand_file", entityId: id,
          metadata: { businessBrandId, folderId, sizeBytes: bytes.length, mimeType: check.mime, sha256 },
        }});
        return "saved";
      });
      if (recorded === "saved") return jsonResponse({ ok: true, id }, 201);
      await storage.remove([path]);
      return jsonResponse({ ok: false, code: recorded }, recorded === "not_found" ? 404 : 409);
    } catch (error) {
      // On an ambiguous commit, look up the metadata before removing its object.
      const saved = await prisma.workspaceFile.findUnique({ where: { id }, select: { id: true } }).catch(() => undefined);
      if (saved) return jsonResponse({ ok: true, id }, 201);
      if (saved === null) await storage.remove([path]).catch(() => undefined);
      throw error;
    }
  } catch (error) {
    return handleApiError("workspace-file-upload", error, "The file could not be uploaded.");
  }
}
