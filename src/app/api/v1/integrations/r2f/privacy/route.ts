import { randomInt, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { getPrisma } from "@/lib/db/prisma";
import { sendMailViaSmtp } from "@/lib/auth/otp/smtp";
import { readR2FIntakeConfig } from "@/lib/integrations/r2f/config";
import { verifyR2FRequest } from "@/lib/integrations/r2f/signature";
import {
  canIssueR2FPrivacyCode,
  hashR2FPrivacyCode,
  validateR2FPrivacyPayload,
  verifyR2FPrivacyCode,
} from "@/lib/integrations/r2f/privacy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAXIMUM_BODY_SIZE = 8_000;
const CODE_TTL_MS = 5 * 60 * 1000;
const CODE_COOLDOWN_MS = 60 * 1000;
const CODE_WINDOW_MS = 60 * 60 * 1000;
const MAX_CODES_PER_HOUR = 3;
const MAX_CODE_ATTEMPTS = 5;
const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,24}$/i;

function noStore(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}

function smtpConfig() {
  const user = process.env.EMAIL_USER?.trim() ?? "";
  const password = (process.env.EMAIL_PASSWORD || process.env.GMAIL_APP_PASSWORD || "").trim();
  const from = (process.env.SENDER_EMAIL || user).trim();
  const host = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const port = Number(process.env.SMTP_PORT || "587");
  if (!user || !password || !EMAIL_RE.test(user) || !EMAIL_RE.test(from) ||
      !/^[A-Za-z0-9.-]{1,253}$/.test(host) || ![465, 587].includes(port)) return null;
  return { user, password, from, host, port };
}

function codeMessage(language: "fr" | "en" | "es", code: string) {
  if (language === "en") return {
    subject: "R2F privacy request verification",
    text: `Your R2F verification code is ${code}. It expires in five minutes. If you did not request this code, you can ignore this email. Never share this code.`,
  };
  if (language === "es") return {
    subject: "Verificación de solicitud de privacidad R2F",
    text: `Su código de verificación R2F es ${code}. Caduca en cinco minutos. Si no solicitó este código, ignore este mensaje. Nunca comparta este código.`,
  };
  return {
    subject: "Vérification d'une demande de confidentialité R2F",
    text: `Votre code de vérification R2F est ${code}. Il expire dans cinq minutes. Si vous n'avez pas demandé ce code, ignorez ce courriel. Ne partagez jamais ce code.`,
  };
}

function failure(status: number, error: string) {
  return noStore({ ok: false, error }, status);
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) return failure(415, "content_type_required");
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAXIMUM_BODY_SIZE) return failure(413, "payload_too_large");
  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > MAXIMUM_BODY_SIZE) return failure(413, "payload_too_large");

  const config = readR2FIntakeConfig();
  const signature = verifyR2FRequest(rawBody, request.headers, config);
  if (!signature.valid) return failure(signature.status, signature.error);

  let decoded: unknown;
  try { decoded = JSON.parse(rawBody); } catch { return failure(400, "invalid_json"); }
  const parsed = validateR2FPrivacyPayload(decoded);
  if (!parsed.ok) return noStore({ ok: false, error: "invalid_privacy_request", fieldErrors: parsed.fieldErrors }, 400);
  const payload = parsed.value;
  if (payload.requestId !== signature.eventId) return failure(401, "event_id_mismatch");
  if (!config.enabled) return failure(503, "r2f_integration_unavailable");

  const prisma = getPrisma();
  if (!prisma) return failure(503, "database_unavailable");

  if (payload.operation === "request_code") {
    const smtp = smtpConfig();
    if (!smtp) return failure(503, "smtp_unavailable");
    const now = new Date();
    const previous = await prisma.r2FPrivacyChallenge.findUnique({ where: { requestId: payload.requestId } });
    if (previous) {
      if (previous.clientId !== config.clientId || previous.email !== payload.email || previous.expiresAt <= now || previous.consumedAt) {
        return failure(409, "request_id_already_used");
      }
      if (!previous.emailSentAt) return failure(503, "verification_delivery_uncertain");
      return noStore({ ok: true, challengeId: previous.id, expiresInSeconds: Math.max(0, Math.floor((previous.expiresAt.getTime() - now.getTime()) / 1000)), duplicate: true });
    }
    const recent = await prisma.r2FPrivacyChallenge.findFirst({
      where: { clientId: config.clientId, email: payload.email, createdAt: { gte: new Date(now.getTime() - CODE_COOLDOWN_MS) }, consumedAt: null },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (recent) return failure(429, "verification_cooldown");
    const count = await prisma.r2FPrivacyChallenge.count({
      where: { clientId: config.clientId, email: payload.email, createdAt: { gte: new Date(now.getTime() - CODE_WINDOW_MS) } },
    });
    if (count >= MAX_CODES_PER_HOUR) return failure(429, "verification_rate_limited");
    const tenantCount = await prisma.r2FPrivacyChallenge.count({
      where: { clientId: config.clientId, createdAt: { gte: new Date(now.getTime() - CODE_WINDOW_MS) } },
    });
    if (!canIssueR2FPrivacyCode(tenantCount)) return failure(429, "verification_tenant_rate_limited");

    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const expiresAt = new Date(now.getTime() + CODE_TTL_MS);
    const challengeId = randomUUID();
    const challenge = await prisma.r2FPrivacyChallenge.create({
      data: {
        id: challengeId,
        clientId: config.clientId,
        requestId: payload.requestId,
        email: payload.email,
        codeHash: hashR2FPrivacyCode(config.secret, challengeId, code),
        language: payload.language,
        expiresAt,
      },
      select: { id: true, expiresAt: true },
    });
    try {
      const message = codeMessage(payload.language, code);
      await sendMailViaSmtp({ ...smtp, to: payload.email, subject: message.subject, text: message.text });
      await prisma.r2FPrivacyChallenge.update({ where: { id: challenge.id }, data: { emailSentAt: new Date() } });
    } catch {
      await prisma.r2FPrivacyChallenge.delete({ where: { id: challenge.id } }).catch(() => undefined);
      console.error("[r2f-privacy] SMTP verification delivery failed");
      return failure(503, "verification_delivery_failed");
    }
    return noStore({ ok: true, challengeId: challenge.id, expiresInSeconds: 300, duplicate: false });
  }

  const previousRequest = await prisma.r2FPrivacyRequest.findUnique({ where: { requestId: payload.requestId } });
  if (previousRequest) {
    if (previousRequest.clientId !== config.clientId || previousRequest.email !== payload.email || previousRequest.action !== payload.action || previousRequest.details !== payload.details) {
      return failure(409, "request_id_already_used");
    }
    const duplicateRecords = payload.action === "access" && previousRequest.status === "fulfilled"
      ? await prisma.lead.findMany({
          where: { clientId: config.clientId, email: { equals: payload.email, mode: "insensitive" } },
          orderBy: { createdAt: "asc" },
          take: 500,
          select: { id: true, name: true, email: true, phone: true, message: true, status: true, priority: true, valueCents: true, currency: true, metadata: true, createdAt: true, updatedAt: true },
        })
      : undefined;
    return noStore({ ok: true, reference: previousRequest.reference, status: previousRequest.status, resultCount: previousRequest.resultCount ?? 0, ...(duplicateRecords ? { records: duplicateRecords } : {}), duplicate: true });
  }

  const challenge = await prisma.r2FPrivacyChallenge.findUnique({ where: { id: payload.challengeId } });
  const now = new Date();
  if (!challenge || challenge.clientId !== config.clientId || challenge.email !== payload.email ||
      challenge.consumedAt || challenge.expiresAt <= now || challenge.attempts >= MAX_CODE_ATTEMPTS) {
    return failure(401, "verification_invalid_or_expired");
  }
  if (!verifyR2FPrivacyCode(config.secret, challenge.id, payload.code, challenge.codeHash)) {
    await prisma.r2FPrivacyChallenge.updateMany({
      where: { id: challenge.id, consumedAt: null, attempts: { lt: MAX_CODE_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    return failure(401, "verification_invalid_or_expired");
  }

  const reference = "R2F-" + randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase();
  let records: Array<Record<string, unknown>> = [];
  try {
    const result = await prisma.$transaction(async (tx) => {
      const consumed = await tx.r2FPrivacyChallenge.updateMany({
        where: {
          id: challenge.id,
          clientId: config.clientId,
          email: payload.email,
          consumedAt: null,
          expiresAt: { gt: now },
          attempts: { lt: MAX_CODE_ATTEMPTS },
        },
        data: { consumedAt: now },
      });
      if (consumed.count !== 1) throw new Error("privacy_verification_already_consumed");
      let status: "received" | "fulfilled" = "received";
      let resultCount: number | null = null;
      let completedAt: Date | null = null;

      if (payload.action === "access") {
        const total = await tx.lead.count({
          where: { clientId: config.clientId, email: { equals: payload.email, mode: "insensitive" } },
        });
        resultCount = total;
        if (total <= 500) {
          const rows = await tx.lead.findMany({
            where: { clientId: config.clientId, email: { equals: payload.email, mode: "insensitive" } },
            orderBy: { createdAt: "asc" },
            take: 500,
            select: { id: true, name: true, email: true, phone: true, message: true, status: true, priority: true, valueCents: true, currency: true, metadata: true, createdAt: true, updatedAt: true },
          });
          records = rows as unknown as Array<Record<string, unknown>>;
          status = "fulfilled";
          completedAt = now;
        }
      } else if (payload.action === "consent_withdrawal") {
        const affected = await tx.$executeRaw`
          UPDATE "leads"
          SET "metadata" = jsonb_set(
            COALESCE("metadata", '{}'::jsonb),
            '{consent}',
            COALESCE("metadata"->'consent', '{}'::jsonb) ||
              jsonb_build_object('marketing', false, 'withdrawnAt', ${now.toISOString()}::text),
            true
          ),
          "updatedAt" = ${now}
          WHERE "clientId" = ${config.clientId}::uuid
            AND lower("email") = ${payload.email}
        `;
        resultCount = Number(affected);
        status = "fulfilled";
        completedAt = now;
      }

      const requestRow = await tx.r2FPrivacyRequest.create({
        data: {
          clientId: config.clientId,
          requestId: payload.requestId,
          reference,
          email: payload.email,
          action: payload.action,
          status,
          language: payload.language,
          details: payload.details,
          verifiedAt: now,
          resultCount,
          completedAt,
        },
        select: { id: true, reference: true, status: true, resultCount: true },
      });
      await tx.r2FPrivacyRequestEvent.create({
        data: {
          requestId: requestRow.id,
          clientId: config.clientId,
          eventType: status === "fulfilled" ? "REQUEST_FULFILLED" : "REQUEST_RECEIVED",
          metadata: { action: payload.action, status, resultCount },
        },
      });
      await tx.auditLog.create({
        data: {
          clientId: config.clientId,
          action: "r2f_privacy_request_" + status,
          entityType: "R2FPrivacyRequest",
          entityId: requestRow.id,
          metadata: { action: payload.action, reference: requestRow.reference, resultCount },
        },
      });
      await tx.notification.create({
        data: {
          clientId: config.clientId,
          type: "system",
          title: "R2F privacy request",
          message: (payload.action + " · " + requestRow.reference).slice(0, 500),
          relatedEntityType: "r2f_privacy_request",
          relatedEntityId: requestRow.id,
        },
      });
      return requestRow;
    });
    return noStore({ ok: true, reference: result.reference, status: result.status, resultCount: result.resultCount ?? 0, ...(payload.action === "access" && result.status === "fulfilled" ? { records } : {}), ...(payload.action === "access" && result.status === "received" ? { requiresManualCompletion: true } : {}), duplicate: false });
  } catch (error) {
    console.error("[r2f-privacy] request transaction failed", error instanceof Error ? error.message : "unknown_error");
    return failure(503, "privacy_request_unavailable");
  }
}
