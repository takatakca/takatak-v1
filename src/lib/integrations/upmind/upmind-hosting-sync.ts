import "server-only";
import type { Prisma } from "@prisma/client";

import { getPrisma } from "@/lib/db/prisma";
import { listUpmindClientContractProducts } from "@/lib/integrations/upmind/upmind-customers";
import { extractExpiry, hostingStatusForUpmindRecord, upmindRecordId } from "@/lib/integrations/upmind/webhook-payload";
import type { TenantAccess } from "@/lib/security/tenant-access";
import { getUpmindBillingWorkspaceForSession } from "./billing-workspace";
import { UPMIND_HOSTING_PLANS } from "@/lib/website/upmind-config";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function extractHostingPlan(
  record: Record<string, unknown>,
): { productId: string | null; planName: string } | null {
  const product = isRecord(record.product) ? record.product : null;
  const productId = upmindRecordId(record.product_id) ?? upmindRecordId(product?.id);
  const known = UPMIND_HOSTING_PLANS.find((plan) => plan.id.toLowerCase() === productId?.toLowerCase());
  if (known) return { productId: known.id, planName: known.name };
  const name = asString(record.product_name) ?? asString(product?.name) ?? asString(record.name) ?? asString(record.description);
  return name && name.length < 120 && /\b(?:hosting|hébergement|wordpress|cpanel)\b/iu.test(name)
    ? { productId, planName: name }
    : null;
}

export async function upsertHostingFromUpmindRecord(options: {
  clientId: string;
  record: Record<string, unknown>;
  source: "upmind_contract_products" | "upmind_webhook";
  hookCode?: string;
  contractProductId: string;
}): Promise<boolean> {
  const prisma = getPrisma();
  if (!prisma) {
    return false;
  }

  const plan = extractHostingPlan(options.record);
  if (!plan) {
    return false;
  }

  const renewalDate = extractExpiry(options.record);
  const status = hostingStatusForUpmindRecord(options.record, options.hookCode);
  await prisma.$transaction(async (tx) => {
    const lock = `upmind-hosting:${options.clientId}:${options.contractProductId}`;
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${lock}, 0))`;
    const existing = await tx.hostingService.findFirst({
      where: {
        clientId: options.clientId,
        OR: [
          { metadata: { path: ["upmindContractProductId"], equals: options.contractProductId } },
          { AND: [
            { metadata: { path: ["upmindOrderId"], equals: options.contractProductId } },
            { metadata: { path: ["upmindHookCode"], string_starts_with: "contract_product_" } },
          ] },
        ],
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true, metadata: true },
    });
    const previous = existing?.metadata;
    const metadata: Prisma.InputJsonObject = {
      ...(previous && !Array.isArray(previous) && typeof previous === "object" ? previous : {}),
      source: options.source,
      upmindContractProductId: options.contractProductId,
      ...(plan.productId ? { upmindProductId: plan.productId } : {}),
      ...(options.hookCode ? { upmindHookCode: options.hookCode } : {}),
    };
    const fields = { planName: plan.planName, ...(renewalDate ? { renewalDate } : {}), metadata };
    if (existing) {
      await tx.hostingService.update({ where: { id: existing.id }, data: { ...fields, ...(status ? { status } : {}) } });
    } else {
      await tx.hostingService.create({ data: { ...fields, clientId: options.clientId, status: status ?? "pending_setup" } });
    }
  });
  return true;
}

export async function syncUpmindHostingForSession(access: TenantAccess): Promise<void> {
  const workspace = await getUpmindBillingWorkspaceForSession(access);
  if (!workspace) return;
  const { clientId, upmindClientId } = workspace;

  let products: unknown[];
  try {
    products = await listUpmindClientContractProducts(upmindClientId);
  } catch {
    return;
  }

  for (const record of products) {
    if (!isRecord(record)) continue;
    const contractProductId = upmindRecordId(record.id);
    if (!contractProductId) continue;
    await upsertHostingFromUpmindRecord({
      clientId, record, source: "upmind_contract_products", contractProductId,
    });
  }
}
