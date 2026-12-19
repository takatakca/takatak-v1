import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Preuve de convergence main ↔ production.
 * Coolify fournit SOURCE_COMMIT au runtime; on n'expose qu'un SHA Git complet.
 * L'absence de SHA valide n'est explicitement pas une preuve de révision.
 */
export async function GET() {
  const sourceCommit = process.env.SOURCE_COMMIT?.trim().toLowerCase();
  const release =
    sourceCommit && /^[0-9a-f]{40}$/.test(sourceCommit) ? sourceCommit : null;

  const response = NextResponse.json(
    { ok: release !== null, app: "TAKATAK", release },
    { status: release !== null ? 200 : 503 },
  );
  response.headers.set("Cache-Control", "no-store");
  if (release) {
    response.headers.set("X-TAKATAK-Release", release);
    response.headers.set("X-TAKATAK-Revision", release);
  }
  return response;
}
