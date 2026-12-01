import type Stripe from "stripe";

import { getPrisma } from "@/lib/db/prisma";
import { getStripe } from "@/lib/billing/social/stripe-client";
import {
  applyPackagePaymentEvent,
  packageWebhookSecret,
} from "@/lib/website-leads/package-payment";
import { jsonResponse } from "@/lib/security/api-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 256_000;

/** Stripe webhook for website package payments (own signing secret). */
export async function POST(request: Request) {
  const secret = packageWebhookSecret();
  if (!secret) return jsonResponse({ ok: false, message: "Website order webhooks are not configured." }, 503);

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, message: "Payload too large." }, 413);
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) return jsonResponse({ ok: false, message: "Missing Stripe signature." }, 400);

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, message: "Payload too large." }, 413);
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, secret);
  } catch {
    return jsonResponse({ ok: false, message: "Invalid Stripe signature." }, 400);
  }

  const prisma = getPrisma();
  if (!prisma) return jsonResponse({ ok: false, message: "Database unavailable." }, 503);

  try {
    const outcome = await applyPackagePaymentEvent(
      prisma as unknown as Parameters<typeof applyPackagePaymentEvent>[0],
      event,
    );
    return jsonResponse({ ok: true, ...outcome }, 200);
  } catch (error) {
    console.error("[website-orders-webhook] apply failed:", error instanceof Error ? error.message : "unknown");
    return jsonResponse({ ok: false, message: "Payment could not be applied." }, 500);
  }
}

export function GET() {
  return jsonResponse({ ok: false, message: "Method not allowed." }, 405);
}
