import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/supabase-server";
import { ensureProfileForSupabaseUser } from "@/lib/auth/profile-sync";
import { createEmploiDirectExperienceLaunch } from "@/lib/experiences/emploidirect-experience-access";
import { handleApiError, jsonResponse } from "@/lib/security/api-response";
import { originFromRequest } from "@/lib/config/app-origin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const state = new URL(request.url).searchParams.get("state") || "";
  if (!/^[A-Za-z0-9_-]{43}$/.test(state)) {
    return jsonResponse(
      { ok: false, message: "Invalid EMPLOIDIRECT launch state." },
      400,
    );
  }

  const user = await getSessionUser();
  if (!user) {
    const next =
      "/api/experiences/emploidirect/launch?state=" +
      encodeURIComponent(state);
    return NextResponse.redirect(
      new URL(
        "/login?next=" + encodeURIComponent(next),
        originFromRequest(request),
      ),
    );
  }

  const sync = await ensureProfileForSupabaseUser(user, {
    createPersonalWorkspace: false,
  });
  if (sync.outcome === "denied") {
    return jsonResponse(
      { ok: false, message: "EMPLOIDIRECT access denied." },
      403,
    );
  }
  if (sync.outcome === "unavailable" || sync.outcome === "error") {
    return jsonResponse(
      { ok: false, message: "TAKATAK identity temporarily unavailable." },
      503,
    );
  }

  try {
    const url = await createEmploiDirectExperienceLaunch(user.id, state);
    const response = NextResponse.redirect(url, 303);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  } catch (error) {
    return handleApiError(
      "emploidirect-launch",
      error,
      "EMPLOIDIRECT launch failed.",
    );
  }
}
