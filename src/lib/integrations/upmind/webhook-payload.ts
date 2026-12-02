import type { HostingStatus } from "@prisma/client";

export type UpmindWebhookEnvelope = {
  webhookEventId: string | null;
  hookCategory: string;
  hookCode: string;
  objectType: string;
  objectId: string | null;
  object: Record<string, unknown>;
};

const HOSTING_HOOK_STATUS: ReadonlyMap<string, HostingStatus> = new Map([
  ["contract_product_created", "pending_setup"],
  ["contract_product_awaiting_activation", "pending_setup"],
  ["contract_product_activated", "active_internal"],
  ["contract_product_setup_failed", "failed"],
  ["contract_product_suspended", "paused"],
  ["contract_product_unsuspended", "active_internal"],
  ["contract_product_cancelled", "cancelled"],
  ["contract_product_canceled", "cancelled"],
  ["contract_product_closed", "cancelled"],
  ["provision_result_success", "active_internal"],
  ["provision_result_error", "failed"],
]);

const HOSTING_RECORD_STATUS: ReadonlyMap<string, HostingStatus> = new Map([
  ["active", "active_internal"],
  ["activated", "active_internal"],
  ["provisioned", "active_internal"],
  ["inactive", "pending_setup"],
  ["awaiting_activation", "pending_setup"],
  ["suspended", "paused"],
  ["paused", "paused"],
  ["cancelled", "cancelled"],
  ["canceled", "cancelled"],
  ["refunded", "cancelled"],
  ["failed", "failed"],
  ["setup_failed", "failed"],
  ["error", "failed"],
]);

function statusKey(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase().replace(/[-\s]+/g, "_") : "";
}

export function hostingStatusForUpmindRecord(record: Record<string, unknown>, hookCode?: string): HostingStatus | null {
  const hook = statusKey(hookCode).replace(/_hook$/, "");
  const hookStatus = HOSTING_HOOK_STATUS.get(hook);
  if (hookStatus) return hookStatus;
  if (hook.startsWith("invoice_")) return null;

  const status = isRecord(record.status) ? record.status.code : record.status;
  const lifecycle = HOSTING_RECORD_STATUS.get(statusKey(status)) ?? HOSTING_RECORD_STATUS.get(statusKey(record.state));
  if (lifecycle) return lifecycle;
  const provisioning = statusKey(record.provision_status);
  if (provisioning === "success" || provisioning === "complete" || provisioning === "completed") return "active_internal";
  return HOSTING_RECORD_STATUS.get(provisioning) ?? null;
}

export function upmindRecordId(value: unknown): string | null {
  if (typeof value === "number") return Number.isSafeInteger(value) && value > 0 ? String(value) : null;
  return typeof value === "string" && /^[a-z0-9_-]{1,100}$/i.test(value.trim()) ? value.trim() : null;
}

export function extractHostingContractProduct(envelope: UpmindWebhookEnvelope): { id: string; record: Record<string, unknown> } | null {
  if (envelope.objectType === "contract_product") {
    const objectId = upmindRecordId(envelope.objectId);
    const recordId = upmindRecordId(envelope.object.id);
    if (objectId && recordId && objectId !== recordId) return null;
    const id = recordId ?? objectId;
    return id ? { id, record: envelope.object } : null;
  }
  if (envelope.objectType === "provision_result" && isRecord(envelope.object.contract_product)) {
    const record = envelope.object.contract_product;
    const id = upmindRecordId(record.id);
    return id ? { id, record } : null;
  }
  return null;
}

const DOMAIN_KEY_HINTS = [
  "domain",
  "domain_name",
  "domainname",
  "fqdn",
  "hostname",
  "sld",
];

const APPLY_HOOK_FRAGMENTS = [
  "contract_product_created",
  "contract_product_awaiting_activation",
  "contract_product_activated",
  "contract_product_setup_failed",
  "contract_product_renewed",
  "contract_product_cancelled",
  "invoice_paid",
  "invoice_created",
  "invoice_cancelled",
  "invoice_refunded",
  "invoice_payment_received",
  "invoice_payment_refunded",
  "invoice_payment_failed",
  "provision_result_success",
  "provision_result_error",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function isLikelyDomainName(value: string): boolean {
  const candidate = value.trim().toLowerCase();
  if (!candidate || candidate.includes("@") || candidate.includes(" ")) {
    return false;
  }
  if (candidate.length < 4 || candidate.length > 253) {
    return false;
  }
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(candidate)) {
    return false;
  }
  if (candidate.endsWith(".local") || candidate.endsWith(".test")) {
    return false;
  }
  return /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(candidate);
}

function domainFromText(value: string): string | null {
  if (isLikelyDomainName(value)) {
    return value.trim().toLowerCase();
  }
  const match = value.match(
    /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}\b/i,
  );
  if (!match || match[0].includes("@")) {
    return null;
  }
  return isLikelyDomainName(match[0]) ? match[0].toLowerCase() : null;
}

function collectDomains(
  value: unknown,
  depth: number,
  found: Set<string>,
): void {
  if (depth > 6 || value == null) {
    return;
  }
  if (typeof value === "string") {
    const domain = domainFromText(value);
    if (domain) {
      found.add(domain);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectDomains(item, depth + 1, found);
    }
    return;
  }
  if (!isRecord(value)) {
    return;
  }

  const skipKey =
    /email|portal|url|phone|ip_address|picture|language|currency|password|hash/i;

  for (const [key, nested] of Object.entries(value)) {
    if (DOMAIN_KEY_HINTS.includes(key.toLowerCase())) {
      collectDomains(nested, depth + 1, found);
    }
  }

  for (const [key, nested] of Object.entries(value)) {
    if (skipKey.test(key) || DOMAIN_KEY_HINTS.includes(key.toLowerCase())) {
      continue;
    }
    collectDomains(nested, depth + 1, found);
  }
}

export function collectDomainNames(value: unknown): string[] {
  const found = new Set<string>();
  collectDomains(value, 0, found);
  return [...found];
}

export function parseUpmindWebhookPayload(
  rawBody: string,
): UpmindWebhookEnvelope | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody) as unknown;
  } catch {
    return null;
  }
  if (!isRecord(parsed)) {
    return null;
  }

  const object = isRecord(parsed.object) ? parsed.object : {};

  return {
    webhookEventId: asString(parsed.webhook_event_id),
    hookCategory: (asString(parsed.hook_category) ?? "").toLowerCase(),
    hookCode: (asString(parsed.hook_code) ?? "").toLowerCase(),
    objectType: (asString(parsed.object_type) ?? "").toLowerCase(),
    objectId: upmindRecordId(parsed.object_id) ?? upmindRecordId(object.id),
    object,
  };
}

export function extractUpmindClientId(
  envelope: UpmindWebhookEnvelope,
): string | null {
  const object = envelope.object;
  const nestedClient = isRecord(object.client) ? object.client : null;
  const product = isRecord(object.contract_product) ? object.contract_product : null;
  const contract = isRecord(object.contract) ? object.contract : isRecord(product?.contract) ? product.contract : null;
  return (
    upmindRecordId(object.client_id) ??
    upmindRecordId(nestedClient?.id) ??
    upmindRecordId(product?.client_id) ??
    upmindRecordId(contract?.client_id) ??
    (envelope.hookCategory === "client" || envelope.objectType === "client"
      ? upmindRecordId(object.id)
      : null)
  );
}

export function extractDomainName(
  envelope: UpmindWebhookEnvelope,
): string | null {
  return collectDomainNames(envelope.object)[0] ?? null;
}

export function webhookAppliesToDomain(
  envelope: UpmindWebhookEnvelope,
): boolean {
  const code = envelope.hookCode.replace(/_hook$/, "");
  return APPLY_HOOK_FRAGMENTS.some(
    (fragment) => code === fragment || code.includes(fragment),
  );
}

export function webhookAppliesToHosting(envelope: UpmindWebhookEnvelope): boolean {
  const code = statusKey(envelope.hookCode).replace(/_hook$/, "");
  return HOSTING_HOOK_STATUS.has(code) || code === "contract_product_renewed" || code === "contract_product_package_changed";
}

export function domainStatusForHook(
  hookCode: string,
): "pending_connection" | "tracked" | "cancelled" {
  const code = hookCode.replace(/_hook$/, "");
  if (
    code.includes("cancelled") ||
    code.includes("refunded")
  ) {
    return "cancelled";
  }
  if (
    code.includes("activated") ||
    code.includes("renewed") ||
    code.includes("provision_result_success")
  ) {
    return "tracked";
  }
  if (code.includes("setup_failed") || code.includes("provision_result_error")) {
    return "pending_connection";
  }
  return "pending_connection";
}

function asDate(value: unknown): Date | null {
  const text = asString(value);
  if (!text) {
    return null;
  }
  const parsed = new Date(text.replace(" ", "T"));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function extractExpiry(object: Record<string, unknown>): Date | null {
  return (
    asDate(object.expiry_date) ??
    asDate(object.expiry_datetime) ??
    asDate(object.expires_at) ??
    asDate(object.next_due_date) ??
    asDate(object.paid_until) ??
    asDate(object.renewal_date)
  );
}

export function extractAutoRenew(object: Record<string, unknown>): boolean | null {
  const value =
    object.auto_renew ?? object.autoRenew ?? object.renew_on ?? object.renewOn;
  if (typeof value === "boolean") {
    return value;
  }
  if (value === 1 || value === "1" || value === "true") {
    return true;
  }
  if (value === 0 || value === "0" || value === "false") {
    return false;
  }
  return null;
}
