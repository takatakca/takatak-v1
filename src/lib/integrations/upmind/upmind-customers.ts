import "server-only";

import { validateEmail } from "@/lib/auth/registration-validation";
import {
  getUpmindApiBaseUrl,
  getUpmindApiKey,
  getUpmindBrandId,
} from "./env";

/**
 * Upmind billing-customer helpers.
 *
 * Endpoints come from the former TAKATAK backend that already talked to
 * https://api.upmind.io/api (GET /admin/clients). See
 * https://apidocs.upmind.com/
 */

const TIMEOUT_MS = 15000;
const PAGE_SIZE = 25;
const MAX_SEARCH_RESULTS = 100;

async function upmindRequest(
  method: "GET",
  path: string,
  options?: { query?: Record<string, string>; signal?: AbortSignal },
): Promise<{ ok: boolean; status: number; payload: unknown }> {
  const base = getUpmindApiBaseUrl();
  const key = getUpmindApiKey();
  const url = new URL(`${base}${path.startsWith("/") ? path : `/${path}`}`);

  if (options?.query) {
    for (const [name, value] of Object.entries(options.query)) {
      url.searchParams.set(name, value);
    }
  }

  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    signal: options?.signal ?? AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  const payload: unknown = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, payload };
}

function upmindId(value: unknown): string | null {
  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) return String(value);
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value) ? value : null;
}

// Match the backend's counted limit/offset contract. A later page may contain
// a second match, so a partial provider response cannot establish ownership.
async function findClientIdByEmail(
  email: string,
  brandId: string,
  signal: AbortSignal,
): Promise<string | null> {
  const seen = new Set<string>();
  let total: number | undefined;
  let match: string | null = null;
  do {
    if (signal.aborted) return null;
    const result = await upmindRequest("GET", "/admin/clients", {
      query: { search: email, brand_id: brandId, limit: String(PAGE_SIZE), offset: String(seen.size) },
      signal,
    });
    const page = result.payload as { data?: unknown; total?: unknown; status?: unknown } | null;
    if (!result.ok || !page || (page.status !== undefined && page.status !== "ok") ||
        !Array.isArray(page.data) || typeof page.total !== "number" ||
        !Number.isSafeInteger(page.total) || page.total < 0 || page.total > MAX_SEARCH_RESULTS ||
        (total !== undefined && page.total !== total) || page.data.length > PAGE_SIZE ||
        seen.size + page.data.length > page.total || (seen.size < page.total && !page.data.length)) {
      return null;
    }
    total = page.total;
    for (const row of page.data) {
      const id = upmindId(row?.id);
      if (!id || seen.has(id)) return null;
      seen.add(id);
      if (typeof row.email !== "string" || row.email.trim().toLowerCase() !== email) continue;
      const brand = upmindId(row.brand_id ?? row.brand?.id);
      if (!brand || (row.brand?.id != null && upmindId(row.brand.id) !== brand)) return null;
      if (brand !== brandId) continue;
      if (match) return null;
      match = id;
    }
  } while (seen.size < total);
  return signal.aborted ? null : match;
}

/**
 * Former TAKATAK backend: GET /admin/clients/{id}/orders
 */
export async function listUpmindClientOrders(
  clientId: string,
): Promise<unknown[]> {
  if (!getUpmindApiKey() || !getUpmindApiBaseUrl() || !clientId) {
    return [];
  }

  const result = await upmindRequest(
    "GET",
    `/admin/clients/${encodeURIComponent(clientId)}/orders`,
  );

  if (!result.ok) {
    console.error(
      "[upmind-customers] Order list failed:",
      result.status,
    );
    return [];
  }

  const payload = result.payload as { data?: unknown };
  if (Array.isArray(payload?.data)) {
    return payload.data;
  }
  if (Array.isArray(result.payload)) {
    return result.payload;
  }
  return [];
}

export async function listUpmindClientContractProducts(clientId: string): Promise<unknown[]> {
  if (!getUpmindApiKey() || !getUpmindApiBaseUrl() || !clientId) return [];
  const result = await upmindRequest("GET", `/clients/${encodeURIComponent(clientId)}/contracts/products`);
  if (!result.ok) {
    console.error("[upmind-customers] Contract product list failed:", result.status);
    return [];
  }
  const payload = result.payload as { data?: unknown } | null;
  return Array.isArray(payload?.data) ? payload.data : [];
}

/**
 * Find the billing customer this TAKATAK person already registered.
 * TAKATAK never creates one (owner and client rule, 2026-11-28): the customer
 * registers in billing personally, chooses the password and accepts the terms.
 * Never log the search address or provider response.
 */
export async function findUpmindCustomerId(
  email: string,
  signal: AbortSignal = AbortSignal.timeout(TIMEOUT_MS),
): Promise<string | null> {
  const brand = getUpmindBrandId();
  const normalized = email.trim().toLowerCase();
  if (!getUpmindApiKey() || !getUpmindApiBaseUrl() || !brand || validateEmail(normalized)) {
    return null;
  }

  try {
    return await findClientIdByEmail(normalized, brand, signal);
  } catch {
    console.error("[upmind-customers] Lookup unavailable");
    return null;
  }
}
