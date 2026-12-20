import {
  authorizeEmploiDirectExchange,
  listEmploiDirectWorkspaces,
} from "@/lib/experiences/emploidirect-experience-access";
import { handleApiError, jsonResponse } from "@/lib/security/api-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!authorizeEmploiDirectExchange(request)) {
    return jsonResponse({ ok: false, message: "Forbidden." }, 403);
  }
  if (
    !(request.headers.get("content-type") || "")
      .toLowerCase()
      .startsWith("application/json")
  ) {
    return jsonResponse({ ok: false, message: "JSON required." }, 415);
  }
  const length = Number(request.headers.get("content-length") || "0");
  if (!Number.isFinite(length) || length > 2048) {
    return jsonResponse({ ok: false, message: "Request too large." }, 413);
  }

  let data: unknown;
  try {
    data = await request.json();
  } catch {
    return jsonResponse({ ok: false, message: "Invalid JSON." }, 400);
  }
  const masterIdentityId =
    data && typeof data === "object" && !Array.isArray(data)
      ? (data as Record<string, unknown>).masterIdentityId
      : null;
  if (
    typeof masterIdentityId !== "string" ||
    !/^[0-9a-f-]{36}$/i.test(masterIdentityId)
  ) {
    return jsonResponse(
      { ok: false, message: "Invalid master identity." },
      400,
    );
  }

  try {
    const workspaces = await listEmploiDirectWorkspaces(masterIdentityId);
    const response = jsonResponse({ ok: true, workspaces }, 200);
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  } catch (error) {
    return handleApiError(
      "emploidirect-workspaces",
      error,
      "EMPLOIDIRECT workspace validation failed.",
    );
  }
}
