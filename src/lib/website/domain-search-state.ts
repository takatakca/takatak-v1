/**
 * TAKATAK Domain Search state helpers.
 *
 * Pure, provider-agnostic logic used by the header domain panel. The actual
 * availability/checkout capability lives behind the existing TAKATAK domain
 * layer (see UpmindDac + DomainRequestFallback); nothing here talks to a
 * provider directly, and no provider name is ever surfaced to customers.
 */
import { pricing } from "./pricing";
import { SUPPORTED_DOMAIN_TLDS, type SupportedDomainTld } from "./upmind-config";

export const DOMAIN_PRICE = pricing.domain.register.amount;
export const DOMAIN_TLDS = SUPPORTED_DOMAIN_TLDS;
export type { SupportedDomainTld };

const STORAGE_KEY = "takatak:domain-search";

/** Query parameter the live domain search on /checkout reads and runs at once. */
export const DOMAIN_SEARCH_PARAM = "upm-dac-search";

/**
 * /checkout address that opens the live domain search already run for this
 * name: real availability and the real yearly price for every extension.
 */
export function checkoutDomainSearchHref(label: string): string {
  const name = sanitizeLabel(label);
  return name
    ? `/checkout?${DOMAIN_SEARCH_PARAM}=${encodeURIComponent(name)}`
    : "/checkout";
}

export interface DomainSearchQuery {
  label: string;
  tld: SupportedDomainTld;
  domain: string;
  at: string;
}

/**
 * Turn what a visitor typed into a domain name: "Mon Resto Café.ca" →
 * "monrestocafe". Lower-case, accents removed, spaces dropped, protocol,
 * "www." and path ignored; only letters, digits and dashes stay.
 */
export function sanitizeLabel(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0]
      ?.split(".")[0]
      ?.normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9-]/g, "") ?? ""
  );
}

export type DomainInputError = "empty" | "tooShort" | "invalid" | null;

/** Checks the cleaned name, so capitals, spaces and accents are not errors. */
export function validateLabel(raw: string): DomainInputError {
  if (!raw.trim()) return "empty";
  const label = sanitizeLabel(raw);
  if (!label) return "invalid";
  if (label.length < 2) return "tooShort";
  if (label.length > 63) return "invalid";
  if (label.startsWith("-") || label.endsWith("-")) return "invalid";
  return null;
}

/** If the user typed a full domain, keep their TLD when it is supported. */
export function detectTld(raw: string, fallback: SupportedDomainTld): SupportedDomainTld {
  const parts = raw.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0]?.split(".") ?? [];
  const last = parts.length > 1 ? parts[parts.length - 1] : "";
  return (DOMAIN_TLDS as readonly string[]).includes(last ?? "")
    ? (last as SupportedDomainTld)
    : fallback;
}

export interface DomainCandidate {
  domain: string;
  tld: SupportedDomainTld;
  primary: boolean;
  price: number;
}

/** Primary choice first, then the remaining supported TLDs and one variant. */
export function buildCandidates(label: string, tld: SupportedDomainTld): DomainCandidate[] {
  if (!label) return [];
  const list: DomainCandidate[] = [
    { domain: `${label}.${tld}`, tld, primary: true, price: pricing.domain.byTld[tld] },
  ];
  for (const other of DOMAIN_TLDS) {
    if (other === tld) continue;
    list.push({ domain: `${label}.${other}`, tld: other, primary: false, price: pricing.domain.byTld[other] });
  }
  list.push({ domain: `get${label}.${tld}`, tld, primary: false, price: pricing.domain.byTld[tld] });
  return list;
}

export function saveDomainQuery(q: Omit<DomainSearchQuery, "at">): DomainSearchQuery {
  const stored: DomainSearchQuery = { ...q, at: new Date().toISOString() };
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch {
    /* storage may be unavailable */
  }
  return stored;
}

export function readDomainQuery(): DomainSearchQuery | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DomainSearchQuery) : null;
  } catch {
    return null;
  }
}

export function clearDomainQuery(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}