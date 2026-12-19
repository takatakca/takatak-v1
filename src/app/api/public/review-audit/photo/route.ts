import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
/** Server-side Google Places photo proxy: key never reaches the client. */
export async function GET(request: Request) {
  const name = new URL(request.url).searchParams.get("name") ?? "";
  if (!/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(name)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const apiKey =
    process.env.GOOGLE_PLACES_API_KEY?.trim() ||
    process.env.GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.GOOGLE_MAPS_ROUTES_API_KEY?.trim();
  if (!apiKey) return NextResponse.json({ ok: false }, { status: 404 });
  const upstream = await fetch(
    `https://places.googleapis.com/v1/${name}/media?maxWidthPx=160&maxHeightPx=160`,
    { headers: { "X-Goog-Api-Key": apiKey }, signal: AbortSignal.timeout(6_000) },
  ).catch(() => null);
  if (!upstream?.ok || !upstream.body) return NextResponse.json({ ok: false }, { status: 404 });
  return new NextResponse(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
