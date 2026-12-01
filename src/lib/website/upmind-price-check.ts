// Compares the prices TAKATAK shows on takatak.ca with the prices of the
// billing catalog where the visitor actually pays (hosting plans and domain
// registrations). Pure: the network read lives in scripts/check-upmind-prices.ts.

import { pricing } from "./pricing";
import { UPMIND_HOSTING_PLANS } from "./upmind-config";
import { UPMIND_PLAN_COPY } from "./upmind-plan-copy";

/** Domain products of the billing catalog for the extensions the site sells. */
export const UPMIND_DOMAIN_PRODUCTS = [
  { tld: "ca", id: "196e02e5-136d-420d-097b-0429807875d3" },
  { tld: "com", id: "d5308768-251d-485e-227a-147e390921e6" },
  { tld: "net", id: "2e071d93-1d5e-468d-998f-646028758396" },
  { tld: "org", id: "052d137e-08d2-4103-773a-5495163789e6" },
] as const;

export type CatalogPrice = { months: number; price: number };

export type PriceExpectation = {
  label: string;
  productId: string;
  months: number;
  sitePrice: number;
};

export type PriceFinding = PriceExpectation & {
  catalogPrice: number | null;
  ok: boolean;
};

/** What the site promises, one line per catalog product and billing term. */
export function sitePriceExpectations(): PriceExpectation[] {
  const hosting = pricing.hosting.map((plan, index) => ({
    label: `Hosting ${plan.name}`,
    productId: UPMIND_HOSTING_PLANS[index].id,
    months: 1,
    sitePrice: plan.amount,
  }));
  const domains = UPMIND_DOMAIN_PRODUCTS.map((product) => ({
    label: `Domain .${product.tld}`,
    productId: product.id,
    months: 12,
    sitePrice: pricing.domain.byTld[product.tld],
  }));
  return [...hosting, ...domains];
}

export type DomainFromFinding = { sitePrice: number; lowestPrice: number | null; lowestTld: string | null; ok: boolean };

/**
 * The site shows one "from" price for domains in most places. It must be
 * the lowest yearly registration price among the extensions the site sells.
 */
export function compareDomainFrom(catalog: Record<string, CatalogPrice[] | null>, sitePrice: number = pricing.domain.register.amount): DomainFromFinding {
  let lowestPrice: number | null = null;
  let lowestTld: string | null = null;
  for (const product of UPMIND_DOMAIN_PRODUCTS) {
    const yearly = catalog[product.id]?.find((row) => row.months === 12);
    if (!yearly) return { sitePrice, lowestPrice: null, lowestTld: null, ok: false };
    if (lowestPrice === null || yearly.price < lowestPrice) {
      lowestPrice = yearly.price;
      lowestTld = product.tld;
    }
  }
  const ok = lowestPrice !== null && Math.round(lowestPrice * 100) === Math.round(sitePrice * 100);
  return { sitePrice, lowestPrice, lowestTld, ok };
}

/** Cents-exact comparison; a missing catalog price is a mismatch. */
export function comparePrices(
  expectations: PriceExpectation[],
  catalog: Record<string, CatalogPrice[] | null>,
): PriceFinding[] {
  return expectations.map((expected) => {
    const found = catalog[expected.productId]?.find((row) => row.months === expected.months);
    const catalogPrice = found ? found.price : null;
    return {
      ...expected,
      catalogPrice,
      ok: catalogPrice !== null && Math.round(catalogPrice * 100) === Math.round(expected.sitePrice * 100),
    };
  });
}

export type CardTextFinding = { label: string; productId: string; ok: boolean };

const sameText = (a: string, b: string) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();

/**
 * The plan cards on /checkout show each plan's features in French and English,
 * translated from the catalog's card text. When that text changes in the
 * billing admin, the site translation must change too: a missing or different
 * text is a finding.
 */
export function compareCardText(catalog: Record<string, string | null>): CardTextFinding[] {
  return UPMIND_HOSTING_PLANS.map((plan) => {
    const source = UPMIND_PLAN_COPY[plan.id]?.source;
    const found = catalog[plan.id];
    return {
      label: plan.name,
      productId: plan.id,
      ok: typeof source === "string" && typeof found === "string" && sameText(source, found),
    };
  });
}
