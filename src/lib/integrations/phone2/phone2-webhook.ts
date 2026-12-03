// Phone2 (via Zapier) webhook ingestion for TAKATAK's own phone line,
// (833) 825-2825. Events are stored in the generic `integration_events`
// table — no schema change. The `Provider` enum has no phone2 value and
// migrations are frozen, so rows use provider "internal" (the established
// first-party catch-all) with the real source carried in `eventType`
// ("phone2:<trigger>:<eventId>") and `payload.source`.
import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

import { getPrisma } from "@/lib/db/prisma";
import type { Prisma } from "@prisma/client";

export const PHONE2_SECRET_HEADER = "x-phone2-webhook-secret";

export function getPhone2WebhookSecret(): string {
  return process.env.PHONE2_WEBHOOK_SECRET?.trim() ?? "";
}

export type Phone2VerificationState =
  | "verified"
  | "not_configured"
  | "invalid_secret";

function secretsEqual(expected: string, received: string): boolean {
  const expectedBuffer = Buffer.from(expected, "utf8");
  const receivedBuffer = Buffer.from(received, "utf8");
  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }
  return timingSafeEqual(expectedBuffer, receivedBuffer);
}

export function verifyPhone2Webhook(headers: Headers): Phone2VerificationState {
  const secret = getPhone2WebhookSecret();
  if (!secret) {
    return "not_configured";
  }
  const received = headers.get(PHONE2_SECRET_HEADER)?.trim() ?? "";
  if (!received || !secretsEqual(secret, received)) {
    return "invalid_secret";
  }
  return "verified";
}

export interface Phone2NormalizedEvent {
  eventId: string | null;
  eventType: string;
  direction: string | null;
  fromNumber: string | null;
  toNumber: string | null;
  startedAt: string | null;
  durationSeconds: number | null;
  recordingUrl: string | null;
  transcriptUrl: string | null;
}

function readString(
  payload: Record<string, unknown>,
  keys: string[],
): string | null {
  for (const key of keys) {
    const value = payload[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value);
    }
  }
  return null;
}

function readDurationSeconds(payload: Record<string, unknown>): number | null {
  const raw = readString(payload, [
    "duration_seconds",
    "durationSeconds",
    "duration",
    "call_duration",
    "callDuration",
  ]);
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : null;
}

function readUrl(
  payload: Record<string, unknown>,
  keys: string[],
): string | null {
  const value = readString(payload, keys);
  return value && value.startsWith("http") ? value : null;
}

export function parsePhone2Payload(
  rawBody: string,
): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

export function normalizePhone2Event(
  payload: Record<string, unknown>,
): Phone2NormalizedEvent {
  return {
    eventId: readString(payload, [
      "event_id",
      "eventId",
      "id",
      "call_id",
      "callId",
      "message_id",
      "messageId",
    ]),
    eventType:
      readString(payload, ["event_type", "eventType", "type", "trigger"]) ??
      "event",
    direction: readString(payload, ["direction", "call_direction"]),
    fromNumber: readString(payload, [
      "from_number",
      "fromNumber",
      "from",
      "caller",
      "caller_number",
      "callerNumber",
    ]),
    toNumber: readString(payload, [
      "to_number",
      "toNumber",
      "to",
      "callee",
      "called_number",
      "calledNumber",
    ]),
    startedAt: readString(payload, [
      "started_at",
      "startedAt",
      "start_time",
      "timestamp",
      "created_at",
      "createdAt",
      "date",
    ]),
    durationSeconds: readDurationSeconds(payload),
    recordingUrl: readUrl(payload, [
      "recording_url",
      "recordingUrl",
      "recording",
    ]),
    transcriptUrl: readUrl(payload, [
      "transcript_url",
      "transcriptUrl",
      "transcription_url",
      "transcriptionUrl",
    ]),
  };
}

export function phone2EventTypeKey(
  event: Phone2NormalizedEvent,
  rawBody: string,
): string {
  if (event.eventId) {
    return `phone2:${event.eventType}:${event.eventId}`;
  }
  const hash = createHash("sha256").update(rawBody).digest("hex");
  return `phone2:${event.eventType}:hash:${hash}`;
}

export async function recordPhone2Receipt(
  state: string,
  status: "ignored" | "failed",
): Promise<{ recorded: boolean }> {
  const prisma = getPrisma();
  if (!prisma) return { recorded: false };
  try {
    await prisma.integrationEvent.create({
      data: {
        provider: "internal",
        eventType: "phone2:webhook_received",
        status,
        payload: { source: "phone2", via: "zapier", verificationState: state },
      },
    });
    return { recorded: true };
  } catch {
    return { recorded: false };
  }
}

export async function storePhone2Event(
  event: Phone2NormalizedEvent,
  rawBody: string,
  rawPayload: Record<string, unknown>,
): Promise<{ recorded: boolean; duplicate: boolean }> {
  const prisma = getPrisma();
  if (!prisma) return { recorded: false, duplicate: false };

  const typeKey = phone2EventTypeKey(event, rawBody);
  const already = await prisma.integrationEvent.findFirst({
    where: { provider: "internal", eventType: typeKey },
    select: { id: true },
  });
  if (already) {
    return { recorded: false, duplicate: true };
  }

  const payload: Record<string, unknown> = {
    source: "phone2",
    via: "zapier",
    eventType: event.eventType,
    raw: rawPayload,
  };
  if (event.direction) payload.direction = event.direction;
  if (event.fromNumber) payload.fromNumber = event.fromNumber;
  if (event.toNumber) payload.toNumber = event.toNumber;
  if (event.startedAt) payload.startedAt = event.startedAt;
  if (event.durationSeconds !== null) {
    payload.durationSeconds = event.durationSeconds;
  }
  if (event.recordingUrl) payload.recordingUrl = event.recordingUrl;
  if (event.transcriptUrl) payload.transcriptUrl = event.transcriptUrl;

  await prisma.integrationEvent.create({
    data: {
      provider: "internal",
      eventType: typeKey,
      status: "received",
      payload: payload as Prisma.InputJsonValue,
    },
  });
  return { recorded: true, duplicate: false };
}
