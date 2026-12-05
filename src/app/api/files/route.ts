import type { NextRequest } from "next/server";

import { canUseSharedDrive, listWorkspaceFiles, uploadWorkspaceFile } from "@/lib/files/workspace-files";
import { MAX_FILE_BYTES } from "@/lib/files/workspace-file-rules";
import { handleApiError, jsonResponse } from "@/lib/security/api-response";
import { requireWorkspaceApiPermission } from "@/lib/security/workspace-api";
import { hasValidWriteOrigin } from "@/lib/security/write-request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Dashboard › Files. List: any member who can see the dashboard.
// Upload: members who can create content.

export async function GET() {
  const gate = await requireWorkspaceApiPermission("view_dashboard");
  if (!gate.ok) return gate.response;
  if (!(await canUseSharedDrive(gate.access))) {
    return jsonResponse({ ok: false, message: "Shared files are for members with access to every brand." }, 403);
  }
  try {
    const snapshot = await listWorkspaceFiles(gate.access.activeClientId, gate.access.profileId);
    return jsonResponse({ ok: true, ...snapshot }, 200);
  } catch (error) {
    return handleApiError("workspace-files-list", error, "The files could not be loaded.");
  }
}

export async function POST(request: NextRequest) {
  if (!hasValidWriteOrigin(request)) {
    return jsonResponse({ ok: false, message: "The request origin could not be verified." }, 403);
  }
  const gate = await requireWorkspaceApiPermission("create_content");
  if (!gate.ok) return gate.response;
  if (!(await canUseSharedDrive(gate.access))) {
    return jsonResponse({ ok: false, message: "Shared files are for members with access to every brand." }, 403);
  }

  const contentType = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  if (contentType !== "multipart/form-data") {
    return jsonResponse({ ok: false, message: "This endpoint requires a file upload." }, 415);
  }
  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > MAX_FILE_BYTES + 64 * 1024) {
    return jsonResponse({ ok: false, code: "invalid_input", fieldErrors: { file: "too_large" }, message: "too_large" }, 413);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonResponse({ ok: false, message: "The upload could not be read." }, 400);
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return jsonResponse({ ok: false, code: "invalid_input", fieldErrors: { file: "empty" }, message: "empty" }, 400);
  }
  try {
    const saved = await uploadWorkspaceFile({
      clientId: gate.access.activeClientId,
      profileId: gate.access.profileId,
      file,
      folder: form.get("folder") ?? "",
    });
    return jsonResponse({ ok: true, file: saved }, 201);
  } catch (error) {
    return handleApiError("workspace-files-upload", error, "The file could not be uploaded.");
  }
}
