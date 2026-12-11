// The container liveness endpoint must never initialize or query dependencies.
// Keep diagnostic checks on /api/health and strict readiness on /api/health/ready.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET() {
  return Response.json(
    { alive: true },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
