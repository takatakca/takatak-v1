// Pay-upfront for marketplace website packages. The order is already a Lead
// priced by the server (catalog, never the browser). This module turns that
// Lead into one Stripe Checkout payment and, when Stripe confirms it, marks the
// Lead paid so the dev team can start. Off unless explicitly enabled.

import type { Prisma } from "@prisma/client";
import type Stripe from "stripe";

export const PACKAGE_PAYMENT_PURPOSE = "website_package_order";

export function isPackagePaymentEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return (
    env.WEBSITE_PACKAGE_PAYMENT_ENABLED?.trim() === "1" &&
    Boolean(env.STRIPE_SECRET_KEY?.trim())
  );
}

export function packageWebhookSecret(
  env: Record<string, string | undefined> = process.env,
): string {
  return env.STRIPE_WEBHOOK_SECRET_WEBSITE_ORDERS?.trim() ?? "";
}

interface StoredOrder {
  title?: string;
  tierName?: string;
  totalCents?: number;
}

interface PaymentState {
  status?: string;
  sessionId?: string;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export interface PayableLead {
  id: string;
  email: string | null;
  metadata: unknown;
}

export type PayableCheck =
  | { ok: true; order: Required<StoredOrder> }
  | { ok: false; reason: "not_package_order" | "not_owner" | "already_paid" | "no_amount" };

/** Pure check: may this signed-in visitor pay this Lead's order? */
export function checkPayable(lead: PayableLead, authUserId: string): PayableCheck {
  const meta = asRecord(lead.metadata);
  if (meta.kind !== "package_order") return { ok: false, reason: "not_package_order" };
  if (!authUserId || meta.authUserId !== authUserId) return { ok: false, reason: "not_owner" };
  if ((asRecord(meta.payment) as PaymentState).status === "paid") {
    return { ok: false, reason: "already_paid" };
  }
  const order = asRecord(meta.order) as StoredOrder;
  const total = order.totalCents;
  if (typeof total !== "number" || !Number.isInteger(total) || total < 50) {
    return { ok: false, reason: "no_amount" };
  }
  return {
    ok: true,
    order: {
      title: order.title ?? "Website package",
      tierName: order.tierName ?? "",
      totalCents: total,
    },
  };
}

export function buildCheckoutSessionParams(input: {
  leadId: string;
  reference: string;
  email: string | null;
  order: Required<StoredOrder>;
  origin: string;
  lang: "en" | "fr";
}): Stripe.Checkout.SessionCreateParams {
  const { leadId, reference, email, order, origin, lang } = input;
  const metadata = { purpose: PACKAGE_PAYMENT_PURPOSE, leadId, reference };
  return {
    mode: "payment",
    locale: lang,
    ...(email ? { customer_email: email } : {}),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "cad",
          unit_amount: order.totalCents,
          product_data: {
            name: order.tierName ? `${order.title} (${order.tierName})` : order.title,
          },
        },
      },
    ],
    metadata,
    payment_intent_data: { metadata },
    success_url: `${origin}/checkout?paid=${encodeURIComponent(reference)}`,
    cancel_url: `${origin}/checkout`,
  };
}

type PaymentDb = {
  lead: Pick<Prisma.TransactionClient["lead"], "findUnique" | "update">;
  auditLog: Pick<Prisma.TransactionClient["auditLog"], "create">;
  notification: Pick<Prisma.TransactionClient["notification"], "create">;
  $transaction<T>(fn: (tx: PaymentDb) => Promise<T>): Promise<T>;
};

export type PaymentApplied =
  | { applied: true }
  | { applied: false; reason: string };

/** Webhook side: a paid session for a package order marks its Lead paid (idempotent). */
export async function applyPackagePaymentEvent(
  db: PaymentDb,
  event: Pick<Stripe.Event, "type" | "data">,
): Promise<PaymentApplied> {
  if (
    event.type !== "checkout.session.completed" &&
    event.type !== "checkout.session.async_payment_succeeded"
  ) {
    return { applied: false, reason: "ignored_event" };
  }
  const session = event.data.object as Stripe.Checkout.Session;
  if (session.metadata?.purpose !== PACKAGE_PAYMENT_PURPOSE) {
    return { applied: false, reason: "not_package_payment" };
  }
  if (session.payment_status !== "paid") return { applied: false, reason: "not_paid_yet" };
  const leadId = session.metadata?.leadId;
  if (!leadId) return { applied: false, reason: "no_lead" };

  return db.$transaction(async (tx) => {
    const lead = await tx.lead.findUnique({
      where: { id: leadId },
      select: { id: true, clientId: true, metadata: true, message: true },
    });
    if (!lead) return { applied: false, reason: "lead_not_found" } as const;
    const meta = asRecord(lead.metadata);
    const order = asRecord(meta.order) as StoredOrder;
    if (
      session.currency !== "cad" ||
      typeof order.totalCents !== "number" ||
      session.amount_total !== order.totalCents
    ) {
      return { applied: false, reason: "amount_mismatch" } as const;
    }
    if ((asRecord(meta.payment) as PaymentState).status === "paid") {
      return { applied: false, reason: "already_applied" } as const;
    }
    const reference = leadId.replace(/-/g, "").slice(0, 8).toUpperCase();
    await tx.lead.update({
      where: { id: lead.id },
      data: {
        status: "won_internal",
        priority: "high",
        message: `PAID · ${lead.message ?? ""}`.slice(0, 5000),
        metadata: {
          ...meta,
          payment: {
            status: "paid",
            sessionId: session.id,
            amountCents: session.amount_total,
            currency: "cad",
            paidAt: new Date().toISOString(),
          },
        } as Prisma.InputJsonValue,
      },
    });
    await tx.auditLog.create({
      data: {
        clientId: lead.clientId,
        action: "website_package_paid",
        entityType: "Lead",
        entityId: lead.id,
        metadata: { note: "Stripe payment confirmed for a website package order." },
      },
    });
    await tx.notification.create({
      data: {
        clientId: lead.clientId,
        type: "system",
        title: "Website order paid — ready for the dev team",
        message: `Ref ${reference} · ${(order.totalCents / 100).toFixed(2)} CAD paid`,
        relatedEntityType: "lead",
        relatedEntityId: lead.id,
      },
    });
    return { applied: true } as const;
  });
}
