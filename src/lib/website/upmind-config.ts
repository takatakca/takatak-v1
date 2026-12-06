/**
 * The Dockerfile declares every NEXT_PUBLIC_UPMIND_* build argument, so one that
 * Coolify does not pass reaches the build as an empty string, not as undefined.
 * `??` keeps that empty string; a blank value must fall back to the default.
 * Each process.env name stays written out in full so Next.js can inline it.
 */
function orDefault(value: string | undefined, fallback: string): string {
  return value?.trim() || fallback;
}

const DEFAULT_UPMIND_STORE_ORIGIN = "https://fimjpyw0mnzy.upmind.app";

export const UPMIND_ORDER_CONFIG_URL = orDefault(
  process.env.NEXT_PUBLIC_UPMIND_ORDER_CONFIG_URL,
  `${DEFAULT_UPMIND_STORE_ORIGIN}/order/product`,
);

export const UPMIND_WIDGET_SCRIPT_URL = orDefault(
  process.env.NEXT_PUBLIC_UPMIND_WIDGET_SCRIPT_URL,
  "https://embed.upmind.app/upm-widget.js",
);

export const UPMIND_DAC_SCRIPT_URL = orDefault(
  process.env.NEXT_PUBLIC_UPMIND_DAC_SCRIPT_URL,
  "https://widgets.upmind.app/dac/upm-dac.min.js",
);

export const UPMIND_BRAND_ID = orDefault(
  process.env.NEXT_PUBLIC_UPMIND_BRAND_ID,
  "",
);

export const UPMIND_ACCOUNT_ID = orDefault(
  process.env.NEXT_PUBLIC_UPMIND_ACCOUNT_ID,
  "",
);

export const UPMIND_CURRENCY = orDefault(
  process.env.NEXT_PUBLIC_UPMIND_CURRENCY,
  "CAD",
);

export const UPMIND_HOSTING_PLANS = [
  {
    id: "61e50989-73d2-4752-053c-e45e610832d7",
    name: "Portfolio Hosting",
  },
  {
    id: "1e96d298-537d-4e75-383b-14e120637085",
    name: "Bronze Hosting",
  },
  {
    id: "80d1639e-237d-4395-3e2a-54610589e572",
    name: "Silver Hosting",
  },
  {
    id: "0381d780-e72d-4dd6-701c-8413569926e5",
    name: "Gold Hosting",
  },
] as const;

/**
 * Website creation products in the billing catalog (category "Création de
 * site web", yearly recurring). Read from the public catalog on 2026-12-04:
 * Portfolio CA$499, Services CA$899, E-Commerce CA$1299 every 12 months;
 * Custom has no price and is sold on request.
 */
export const UPMIND_WEBSITE_PRODUCTS = {
  portfolio: { id: "196e02e5-136d-4201-d79a-0429807875d3", name: "Site web Portfolio" },
  services: { id: "052d137e-08d2-4101-363b-5495163789e6", name: "Site web Services" },
  ecommerce: { id: "61e50989-73d2-4750-179b-e45e610832d7", name: "Site web E-Commerce" },
  custom: { id: "1e96d298-537d-4e79-630a-14e120637085", name: "Site web Custom" },
} as const;

function upmindStoreOrigin(): string {
  try {
    return new URL(UPMIND_ORDER_CONFIG_URL).origin;
  } catch {
    return DEFAULT_UPMIND_STORE_ORIGIN;
  }
}

/** The order app selects a catalog product with the `pid` parameter. */
export function upmindProductOrderUrl(productId: string): string {
  return `${upmindStoreOrigin()}/order/product?pid=${encodeURIComponent(productId)}`;
}

export function upmindClientPortalLoginUrl(): string {
  const origin = upmindStoreOrigin();
  return `${origin.startsWith("https://") ? origin : DEFAULT_UPMIND_STORE_ORIGIN}/login`;
}

export const UPMIND_DOMAIN_SEARCH_MODE = orDefault(
  process.env.NEXT_PUBLIC_UPMIND_DOMAIN_SEARCH_MODE,
  "register",
);

export const SUPPORTED_DOMAIN_TLDS = [
  "ca",
  "com",
  "net",
  "org",
] as const;

export type SupportedDomainTld =
  (typeof SUPPORTED_DOMAIN_TLDS)[number];
