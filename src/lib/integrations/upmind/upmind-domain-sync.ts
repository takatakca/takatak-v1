import "server-only";
import type { DomainStatus, Prisma } from "@prisma/client";

import { listUpmindClientOrders } from "@/lib/integrations/upmind/upmind-customers";
import {
  collectDomainNames,
  extractAutoRenew,
  extractExpiry,
} from "@/lib/integrations/upmind/webhook-payload";
import type { TenantAccess } from "@/lib/security/tenant-access";
import { getUpmindBillingWorkspaceForSession } from "./billing-workspace";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function statusFromRecord(
  record: Record<string, unknown>,
): DomainStatus {
  const text = [
    record.status,
    record.state,
    record.provision_status,
  ]
    .filter((value) => typeof value === "string")
    .join(" ")
    .toLowerCase();

  if (text.includes("cancel") || text.includes("refund")) {
    return "cancelled";
  }
  if (text.includes("expir")) {
    return "expiring_soon";
  }
  if (text.includes("active") || text.includes("complete") || text.includes("paid")) {
    return "tracked";
  }
  return "pending_connection";
}

export async function syncUpmindDomainsForSession(access: TenantAccess): Promise<void> {
  const workspace = await getUpmindBillingWorkspaceForSession(access);
  if (!workspace) return;
  const { prisma, clientId, upmindClientId } = workspace;

  let orders: unknown[] = [];
  try {
    orders = await listUpmindClientOrders(upmindClientId);
  } catch {
    return;
  }

  for (const order of orders) {
    if (!isRecord(order)) {
      continue;
    }

    const names = collectDomainNames(order);
    const expiresAt = extractExpiry(order);
    const autoRenew = extractAutoRenew(order);
    const status = statusFromRecord(order);
    const metadata: Prisma.InputJsonValue = {
      source: "upmind_orders",
      upmindClientId,
      upmindOrderId: typeof order.id === "string" ? order.id : null,
    };

    for (const domainName of names) {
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
            registrar: "upmind",
            status,
            ...(expiresAt ? { expiresAt } : {}),
            ...(autoRenew == null ? {} : { autoRenew }),
            metadata,
          },
        });
        continue;
      }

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
  }
}
