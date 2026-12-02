import "server-only";
import type { DomainStatus, Prisma } from "@prisma/client";

import { getPrisma } from "@/lib/db/prisma";
import { resolveUpmindBillingWorkspace } from "./billing-workspace";
import { extractHostingPlan, upsertHostingFromUpmindRecord } from "./upmind-hosting-sync";
import {
  domainStatusForHook,
  extractAutoRenew,
  extractDomainName,
  extractExpiry,
  extractHostingContractProduct,
  extractUpmindClientId,
  webhookAppliesToDomain,
  webhookAppliesToHosting,
  type UpmindWebhookEnvelope,
} from "./webhook-payload";

export type UpmindWebhookApplyResult = {
  duplicate: boolean;
  applied: boolean;
  domainName: string | null;
  reason: string;
};

function eventTypeKey(envelope: UpmindWebhookEnvelope): string {
  if (envelope.webhookEventId) {
    return `upmind_webhook:${envelope.webhookEventId}`;
  }
  return `upmind_webhook:${envelope.hookCode}:${envelope.objectId ?? "none"}`;
}

export async function applyUpmindWebhookEvent(
  envelope: UpmindWebhookEnvelope,
): Promise<UpmindWebhookApplyResult> {
  const prisma = getPrisma();
  if (!prisma) {
    return {
      duplicate: false,
      applied: false,
      domainName: null,
      reason: "database_unavailable",
    };
  }

  const typeKey = eventTypeKey(envelope);
  const already = await prisma.integrationEvent.findFirst({
    where: { provider: "upmind", eventType: typeKey },
    select: { id: true },
  });
  if (already) {
    return {
      duplicate: true,
      applied: false,
      domainName: null,
      reason: "duplicate_event",
    };
  }

  const summary = {
    webhook_event_id: envelope.webhookEventId,
    hook_category: envelope.hookCategory,
    hook_code: envelope.hookCode,
    object_type: envelope.objectType,
    object_id: envelope.objectId,
  };

  const appliesToDomain = webhookAppliesToDomain(envelope);
  const appliesToHosting = webhookAppliesToHosting(envelope);
  if (!appliesToDomain && !appliesToHosting) {
    await prisma.integrationEvent.create({
      data: {
        provider: "upmind",
        eventType: typeKey,
        status: "processed",
        payload: { ...summary, applied: false, note: "not_a_domain_lifecycle_event" },
        processedAt: new Date(),
      },
    });
    return {
      duplicate: false,
      applied: false,
      domainName: null,
      reason: "ignored_hook",
    };
  }

  const domainName = appliesToDomain ? extractDomainName(envelope) : null;
  const upmindClientId = extractUpmindClientId(envelope);
  const hostingContract = appliesToHosting ? extractHostingContractProduct(envelope) : null;
  const hostingPlan = hostingContract ? extractHostingPlan(hostingContract.record) : null;

  if (!domainName && !hostingPlan) {
    await prisma.integrationEvent.create({
      data: {
        provider: "upmind",
        eventType: typeKey,
        status: "processed",
        payload: { ...summary, applied: false, note: "no_domain_or_hosting_in_payload" },
        processedAt: new Date(),
      },
    });
    return {
      duplicate: false,
      applied: false,
      domainName: null,
      reason: "no_domain",
    };
  }

  if (!upmindClientId) {
    await prisma.integrationEvent.create({
      data: {
        provider: "upmind",
        eventType: typeKey,
        status: "processed",
        payload: {
          ...summary,
          applied: false,
          domainName,
          note: "no_upmind_client_id",
        },
        processedAt: new Date(),
      },
    });
    return {
      duplicate: false,
      applied: false,
      domainName,
      reason: "no_upmind_client",
    };
  }

  const workspace = await resolveUpmindBillingWorkspace(prisma, upmindClientId);
  if (!workspace) {
    await prisma.integrationEvent.create({
      data: {
        provider: "upmind",
        eventType: typeKey,
        status: "processed",
        payload: {
          ...summary,
          applied: false,
          domainName,
          upmindClientId,
          note: "no_takatak_workspace",
        },
        processedAt: new Date(),
      },
    });
    return {
      duplicate: false,
      applied: false,
      domainName,
      reason: "no_takatak_workspace",
    };
  }

  const { clientId } = workspace;
  let hostingApplied = false;
  if (hostingContract && hostingPlan) {
    hostingApplied = await upsertHostingFromUpmindRecord({
      clientId,
      record: hostingContract.record,
      source: "upmind_webhook",
      hookCode: envelope.hookCode,
      contractProductId: hostingContract.id,
    });
  }

  if (domainName) {
    const status = domainStatusForHook(envelope.hookCode) as DomainStatus;
    const expiresAt = extractExpiry(envelope.object);
    const autoRenew = extractAutoRenew(envelope.object);
    const metadata: Prisma.InputJsonValue = {
      source: "upmind_webhook",
      upmindObjectId: envelope.objectId,
      upmindHookCode: envelope.hookCode,
      upmindClientId,
      lastWebhookEventId: envelope.webhookEventId,
    };

    const existing = await prisma.domainAsset.findFirst({
      where: {
        clientId,
        domainName: { equals: domainName, mode: "insensitive" },
      },
      select: { id: true },
    });

    if (existing) {
      await prisma.domainAsset.update({
        where: { id: existing.id },
        data: {
          status,
          registrar: "upmind",
          ...(expiresAt ? { expiresAt } : {}),
          ...(autoRenew == null ? {} : { autoRenew }),
          metadata,
        },
      });
    } else {
      await prisma.domainAsset.create({
        data: {
          clientId,
          domainName,
          registrar: "upmind",
          status,
          ...(expiresAt ? { expiresAt } : {}),
          autoRenew: autoRenew ?? false,
          metadata,
        },
      });
    }

    await prisma.integrationEvent.create({
      data: {
        provider: "upmind",
        eventType: typeKey,
        status: "processed",
        payload: {
          ...summary,
          applied: true,
          domainName,
          hostingApplied,
          upmindClientId,
          takatakClientId: clientId,
        },
        processedAt: new Date(),
      },
    });

    return {
      duplicate: false,
      applied: true,
      domainName,
      reason: existing ? "updated" : "created",
    };
  }

  await prisma.integrationEvent.create({
    data: {
      provider: "upmind",
      eventType: typeKey,
      status: "processed",
      payload: {
        ...summary,
        applied: hostingApplied,
        hostingApplied,
        upmindClientId,
        takatakClientId: clientId,
      },
      processedAt: new Date(),
    },
  });

  return {
    duplicate: false,
    applied: hostingApplied,
    domainName: null,
    reason: hostingApplied ? "hosting_created" : "no_domain",
  };
}
