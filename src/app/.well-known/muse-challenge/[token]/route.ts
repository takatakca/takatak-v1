export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Muse Developer Platform domain verification file.
 * The portal issues a token; serving it back proves takatak.ca ownership.
 * Only echoes the token segment requested, no secret involved.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const safe = /^[A-Za-z0-9._-]{1,200}$/.test(token) ? token : "";
  return new Response(safe, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}
