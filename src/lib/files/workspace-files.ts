import "server-only";

import { randomUUID } from "node:crypto";

import { getSupabaseAdminClient } from "@/lib/auth/supabase-admin";
import { getPrisma } from "@/lib/db/prisma";
import {
  checkUpload,
  normalizeFolder,
  storagePathFor,
  WORKSPACE_FILES_BUCKET,
  WORKSPACE_MAX_FILES,
  WORKSPACE_QUOTA_BYTES,
  cleanFileName,
  fileExtension,
} from "@/lib/files/workspace-file-rules";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";
import type { ClientScopedAccess } from "@/lib/security/workspace-guard";
import { ServiceError } from "@/lib/services/service-error";
import { scanForMalware } from "@/lib/website-leads/malware-scan";

// Dashboard › Files. Every function takes the active workspace id from the
// server-side access check, never from the browser, and every query filters
// on it. Bytes go to the private bucket through the service key only.

export interface WorkspaceFileRow {
  id: string;
  folder: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  uploadedByMe: boolean;
}

export interface WorkspaceFilesSnapshot {
  files: WorkspaceFileRow[];
  folders: string[];
  usedBytes: number;
  fileCount: number;
  quotaBytes: number;
  maxFiles: number;
}

function db() {
  const prisma = getPrisma();
  if (!prisma) throw new ServiceError("unavailable", "Files are not available right now.");
  return prisma;
}

function storage() {
  const admin = getSupabaseAdminClient();
  if (!admin) throw new ServiceError("unavailable", "File storage is not configured.");
  return admin.storage.from(WORKSPACE_FILES_BUCKET);
}

/**
 * Shared workspace files belong to no brand. A member limited to some brands
 * does not see them, like other unbranded records; owners, admins and members
 * with every brand do. Fails closed when the brand check itself fails.
 */
export async function canUseSharedDrive(access: ClientScopedAccess): Promise<boolean> {
  return (await loadBrandRestriction(access)) === null;
}

/** True when the server has what Files needs (database and storage key). */
export function workspaceFilesConfigured(): boolean {
  return getPrisma() !== null && getSupabaseAdminClient() !== null;
}

async function usage(clientId: string) {
  const totals = await db().workspaceFile.aggregate({
    where: { clientId },
    _sum: { sizeBytes: true },
    _count: { _all: true },
  });
  return { usedBytes: totals._sum.sizeBytes ?? 0, fileCount: totals._count._all };
}

export async function listWorkspaceFiles(clientId: string, profileId: string): Promise<WorkspaceFilesSnapshot> {
  const prisma = db();
  const [rows, totals, folderRows] = await Promise.all([
    prisma.workspaceFile.findMany({
      where: { clientId },
      orderBy: [{ createdAt: "desc" }],
      take: WORKSPACE_MAX_FILES,
      select: { id: true, folder: true, originalName: true, mimeType: true, sizeBytes: true, createdAt: true, uploadedByProfileId: true },
    }),
    usage(clientId),
    prisma.workspaceFile.findMany({ where: { clientId }, distinct: ["folder"], select: { folder: true } }),
  ]);
  return {
    files: rows.map((row) => ({
      id: row.id,
      folder: row.folder,
      name: row.originalName,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      createdAt: row.createdAt.toISOString(),
      uploadedByMe: row.uploadedByProfileId === profileId,
    })),
    folders: folderRows.map((row) => row.folder).filter(Boolean),
    usedBytes: totals.usedBytes,
    fileCount: totals.fileCount,
    quotaBytes: WORKSPACE_QUOTA_BYTES,
    maxFiles: WORKSPACE_MAX_FILES,
  };
}

async function audit(clientId: string, profileId: string, action: string, fileId: string, metadata: Record<string, unknown>) {
  try {
    await db().auditLog.create({
      data: { clientId, profileId, action, entityType: "workspace_file", entityId: fileId, metadata: metadata as object },
    });
  } catch {
    console.error("[workspace-files] audit entry could not be written");
  }
}

export async function uploadWorkspaceFile(input: {
  clientId: string;
  profileId: string;
  file: File;
  folder: unknown;
}): Promise<WorkspaceFileRow> {
  const folder = normalizeFolder(input.folder);
  if (folder === null) {
    throw new ServiceError("invalid_input", "Invalid folder name.", { fieldErrors: { folder: "invalid" } });
  }
  const totals = await usage(input.clientId);
  const check = checkUpload({
    name: input.file.name,
    browserType: input.file.type,
    sizeBytes: input.file.size,
    usedBytes: totals.usedBytes,
    fileCount: totals.fileCount,
  });
  if (!check.ok) {
    throw new ServiceError(check.reason === "quota" || check.reason === "count" ? "conflict" : "invalid_input", check.reason, {
      status: check.reason === "too_large" ? 413 : undefined,
      fieldErrors: { file: check.reason },
    });
  }

  const bytes = new Uint8Array(await input.file.arrayBuffer());
  if (bytes.byteLength !== input.file.size || bytes.byteLength === 0) {
    throw new ServiceError("invalid_input", "empty", { fieldErrors: { file: "empty" } });
  }
  if (scanForMalware(bytes) === "infected") {
    console.warn("[workspace-files] upload refused by signature scan");
    throw new ServiceError("invalid_input", "infected", { fieldErrors: { file: "infected" } });
  }

  const id = randomUUID();
  const path = storagePathFor(input.clientId, id, check.ext);
  const bucket = storage();
  const uploaded = await bucket.upload(path, bytes, { contentType: check.mimeType, cacheControl: "0", upsert: false });
  if (uploaded.error) {
    console.error("[workspace-files] storage upload failed");
    throw new ServiceError("unavailable", "The file could not be stored. Try again.");
  }

  try {
    const row = await db().workspaceFile.create({
      data: {
        id,
        clientId: input.clientId,
        folder,
        originalName: check.name,
        mimeType: check.mimeType,
        sizeBytes: bytes.byteLength,
        storageBucket: WORKSPACE_FILES_BUCKET,
        storagePath: path,
        uploadedByProfileId: input.profileId,
      },
    });
    await audit(input.clientId, input.profileId, "workspace_file.uploaded", id, { folder, sizeBytes: row.sizeBytes, mimeType: row.mimeType });
    return {
      id: row.id,
      folder: row.folder,
      name: row.originalName,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      createdAt: row.createdAt.toISOString(),
      uploadedByMe: true,
    };
  } catch (error) {
    await bucket.remove([path]).catch(() => undefined);
    throw error;
  }
}

async function ownedFile(clientId: string, fileId: string) {
  const row = await db().workspaceFile.findFirst({ where: { id: fileId, clientId } });
  if (!row) throw new ServiceError("not_found", "File not found.");
  return row;
}

/** One-minute signed link that saves the file under its name. */
export async function workspaceFileDownloadUrl(clientId: string, profileId: string, fileId: string): Promise<string> {
  const row = await ownedFile(clientId, fileId);
  const signed = await storage().createSignedUrl(row.storagePath, 60, { download: row.originalName });
  if (!signed.data?.signedUrl) throw new ServiceError("unavailable", "The download link could not be created.");
  await audit(clientId, profileId, "workspace_file.downloaded", row.id, {});
  return signed.data.signedUrl;
}

export async function updateWorkspaceFile(input: {
  clientId: string;
  profileId: string;
  fileId: string;
  folder?: unknown;
  name?: unknown;
}): Promise<WorkspaceFileRow> {
  const row = await ownedFile(input.clientId, input.fileId);
  const data: { folder?: string; originalName?: string } = {};
  if (input.folder !== undefined) {
    const folder = normalizeFolder(input.folder);
    if (folder === null) throw new ServiceError("invalid_input", "Invalid folder name.", { fieldErrors: { folder: "invalid" } });
    data.folder = folder;
  }
  if (input.name !== undefined) {
    const name = typeof input.name === "string" ? cleanFileName(input.name) : null;
    // A rename keeps the stored type: the extension cannot change.
    if (!name || fileExtension(name) !== fileExtension(row.originalName)) {
      throw new ServiceError("invalid_input", "Invalid file name.", { fieldErrors: { name: "invalid" } });
    }
    data.originalName = name;
  }
  if (!Object.keys(data).length) throw new ServiceError("invalid_input", "Nothing to change.");
  const updated = await db().workspaceFile.update({ where: { id: row.id }, data });
  await audit(input.clientId, input.profileId, "workspace_file.updated", row.id, { fields: Object.keys(data) });
  return {
    id: updated.id,
    folder: updated.folder,
    name: updated.originalName,
    mimeType: updated.mimeType,
    sizeBytes: updated.sizeBytes,
    createdAt: updated.createdAt.toISOString(),
    uploadedByMe: updated.uploadedByProfileId === input.profileId,
  };
}

export async function deleteWorkspaceFile(clientId: string, profileId: string, fileId: string): Promise<void> {
  const row = await ownedFile(clientId, fileId);
  const removed = await storage().remove([row.storagePath]);
  if (removed.error) {
    console.error("[workspace-files] storage delete failed");
    throw new ServiceError("unavailable", "The file could not be deleted. Try again.");
  }
  await db().workspaceFile.delete({ where: { id: row.id } });
  await audit(clientId, profileId, "workspace_file.deleted", row.id, { sizeBytes: row.sizeBytes });
}
