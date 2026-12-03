import { NextResponse } from "next/server";

import { readBoundedText } from "@/lib/http/read-bounded-text";
import {
  normalizePhone2Event,
  parsePhone2Payload,
  storePhone2Event,
  verifyPhone2Webhook,
} from "@/lib/integrations/phone2/phone2-webhook";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BODY_BYTES = 100_000;

// Phone2 -> Zapier -> TAKATAK bridge. Receives telephony events for
// TAKATAK's own Phone2 line (833) 825-2825 forwarded by Zapier's
// "Webhooks by Zapier" POST action, and stores them in the generic
// integration_events table. Authenticated by the shared-secret header
// X-Phone2-Webhook-Secret (value in PHONE2_WEBHOOK_SECRET).
export async function POST(request: Request) {
  const verification = verifyPhone2Webhook(request.headers);
  if (verification !== "verified") {
    return NextResponse.json(
      { provider: "phone2", state: verification, trusted: false, processed: false, recorded: false },
      { status: verification === "not_configured" ? 503 : 401 },
    );
  }
  const contentType = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  if (contentType !== "application/json") {
    return NextResponse.json(
      { error: "Unsupported content type." },
      { status: 415 },
    );
  }

  const rawBody = await readBoundedText(request, MAX_BODY_BYTES);
  if (rawBody === null) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  const payload = parsePhone2Payload(rawBody);
  if (!payload) {
    return NextResponse.json({ error: "Expected a JSON object." }, { status: 400 });
  }

  const event = normalizePhone2Event(payload);
  try {
    const stored = await storePhone2Event(event, rawBody, payload);
    return NextResponse.json({
      provider: "phone2",
      state: "verified",
      trusted: true,
      processed: true,
      recorded: stored.recorded,
      duplicate: stored.duplicate,
      eventType: event.eventType,
    });
  } catch {
    console.error("[phone2-webhook] Event storage unavailable");
    return NextResponse.json(
      { provider: "phone2", state: "storage_unavailable", trusted: true, processed: false, recorded: false },
      { status: 503 },
    );
  }
}
