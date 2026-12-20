import { NextResponse } from "next/server";

import { getMergedMimtJwks } from "@/lib/integrations/mimt/merged-jwks";
import { readMimtHandoffConfig } from "@/lib/integrations/mimt/handoff";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Deliberate Auth + MIMT handoff key set. 503 until both public key families are verified. */
export async function GET(): Promise<NextResponse> {
  const config = readMimtHandoffConfig();
  if (!config) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const jwks = await getMergedMimtJwks(config);
    return NextResponse.json(
      jwks,
      { status: 200, headers: { "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" } },
    );
  } catch {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
