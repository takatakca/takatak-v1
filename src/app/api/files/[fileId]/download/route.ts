import { NextResponse } from "next/server";

import { canUseSharedDrive, workspaceFileDownloadUrl } from "@/lib/files/workspace-files";
import { handleApiError, jsonResponse } from "@/lib/security/api-response";
import { requireWorkspaceApiPermission } from "@/lib/security/workspace-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Sends the member to a one-minute signed link for a file of their workspace. */
export async function GET(_request: Request, context: { params: Promise<{ fileId: string }> }) {
  const gate = await requireWorkspaceApiPermission("view_dashboard");
  if (!gate.ok) return gate.response;
  if (!(await canUseSharedDrive(gate.access))) {
    return jsonResponse({ ok: false, message: "Shared files are for members with access to every brand." }, 403);
  }
  const { fileId } = await context.params;
  if (!UUID.test(fileId)) return jsonResponse({ ok: false, message: "File not found." }, 404);
  try {
    const url = await workspaceFileDownloadUrl(gate.access.activeClientId, gate.access.profileId, fileId);
    const response = NextResponse.redirect(url, 303);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  } catch (error) {
    return handleApiError("workspace-files-download", error, "The file could not be downloaded.");
  }
}
