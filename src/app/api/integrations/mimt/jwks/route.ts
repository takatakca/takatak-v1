import { NextResponse } from "next/server";

import { mimtHandoffJwk, readMimtHandoffConfig } from "@/lib/integrations/mimt/handoff";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public key MIMT uses to verify TAKATAK activation handoffs. 503 until configured. */
export async function GET(): Promise<NextResponse> {
  const config = readMimtHandoffConfig();
  if (!config) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json(
    { keys: [mimtHandoffJwk(config)] },
    { status: 200, headers: { "Cache-Control": "public, max-age=30", "X-Content-Type-Options": "nosniff" } },
  );
}
