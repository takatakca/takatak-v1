import type { NextRequest } from "next/server";

import { canUseSharedDrive, deleteWorkspaceFile, updateWorkspaceFile } from "@/lib/files/workspace-files";
import { handleApiError, jsonResponse } from "@/lib/security/api-response";
import { requireWorkspaceApiPermission } from "@/lib/security/workspace-api";
import { hasValidWriteOrigin, readJsonBody } from "@/lib/security/write-request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Rename or move a file (members who can edit content). */
export async function PATCH(request: NextRequest, context: { params: Promise<{ fileId: string }> }) {
  if (!hasValidWriteOrigin(request)) {
    return jsonResponse({ ok: false, message: "The request origin could not be verified." }, 403);
  }
  const gate = await requireWorkspaceApiPermission("edit_content");
  if (!gate.ok) return gate.response;
  if (!(await canUseSharedDrive(gate.access))) {
    return jsonResponse({ ok: false, message: "Shared files are for members with access to every brand." }, 403);
  }
  const { fileId } = await context.params;
  if (!UUID.test(fileId)) return jsonResponse({ ok: false, message: "File not found." }, 404);
  const body = await readJsonBody(request, 4_096);
  if (!body.ok) return jsonResponse({ ok: false, message: body.message }, body.status);
  const data = (body.body ?? {}) as { folder?: unknown; name?: unknown };
  try {
    const file = await updateWorkspaceFile({
      clientId: gate.access.activeClientId,
      profileId: gate.access.profileId,
      fileId,
      folder: data.folder,
      name: data.name,
    });
    return jsonResponse({ ok: true, file }, 200);
  } catch (error) {
    return handleApiError("workspace-files-update", error, "The file could not be changed.");
  }
}

/** Delete a file and its stored bytes (members who can edit content). */
export async function DELETE(request: NextRequest, context: { params: Promise<{ fileId: string }> }) {
  if (!hasValidWriteOrigin(request)) {
    return jsonResponse({ ok: false, message: "The request origin could not be verified." }, 403);
  }
  const gate = await requireWorkspaceApiPermission("edit_content");
  if (!gate.ok) return gate.response;
  if (!(await canUseSharedDrive(gate.access))) {
    return jsonResponse({ ok: false, message: "Shared files are for members with access to every brand." }, 403);
  }
  const { fileId } = await context.params;
  if (!UUID.test(fileId)) return jsonResponse({ ok: false, message: "File not found." }, 404);
  try {
    await deleteWorkspaceFile(gate.access.activeClientId, gate.access.profileId, fileId);
    return jsonResponse({ ok: true }, 200);
  } catch (error) {
    return handleApiError("workspace-files-delete", error, "The file could not be deleted.");
  }
}
