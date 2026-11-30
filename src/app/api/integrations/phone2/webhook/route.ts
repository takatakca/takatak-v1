import { NextResponse } from "next/server";

import {
  normalizePhone2Event,
  parsePhone2Payload,
  recordPhone2Receipt,
  storePhone2Event,
  verifyPhone2Webhook,
} from "@/lib/integrations/phone2/phone2-webhook";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 100_000;

// Phone2 -> Zapier -> TAKATAK bridge. Receives telephony events for
// TAKATAK's own Phone2 line (833) 825-2825 forwarded by Zapier's
// "Webhooks by Zapier" POST action, and stores them in the generic
// integration_events table. Authenticated by the shared-secret header
// X-Phone2-Webhook-Secret (value in PHONE2_WEBHOOK_SECRET).
export async function POST(request: Request) {
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType && !contentType.includes("application/json")) {
    return NextResponse.json(
      { error: "Unsupported content type." },
      { status: 415 },
    );
  }

  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  const verification = verifyPhone2Webhook(request.headers);

  if (verification === "not_configured") {
    const recorded = await recordPhone2Receipt("not_configured", "ignored");
    return NextResponse.json(
      {
        provider: "phone2",
        state: verification,
        trusted: false,
        processed: false,
        recorded: recorded.recorded,
        message:
          "Webhook secret is not configured (PHONE2_WEBHOOK_SECRET missing).",
      },
      { status: 202 },
    );
  }

  if (verification === "invalid_secret") {
    const recorded = await recordPhone2Receipt("invalid_secret", "failed");
    return NextResponse.json(
      {
        provider: "phone2",
        state: verification,
        trusted: false,
        processed: false,
        recorded: recorded.recorded,
        message: "Missing or invalid X-Phone2-Webhook-Secret header.",
      },
      { status: 401 },
    );
  }

  const payload = parsePhone2Payload(rawBody);
  if (!payload) {
    const recorded = await recordPhone2Receipt("invalid_payload", "ignored");
    return NextResponse.json(
      {
        provider: "phone2",
        state: "verified",
        trusted: true,
        processed: false,
        recorded: recorded.recorded,
        message: "Secret verified, but the JSON body could not be parsed.",
      },
      { status: 200 },
    );
  }

  const event = normalizePhone2Event(payload);
  const stored = await storePhone2Event(event, rawBody, payload);
  return NextResponse.json(
    {
      provider: "phone2",
      state: "verified",
      trusted: true,
      processed: stored.recorded || stored.duplicate,
      recorded: stored.recorded,
      duplicate: stored.duplicate,
      eventType: event.eventType,
    },
    { status: 200 },
  );
}
