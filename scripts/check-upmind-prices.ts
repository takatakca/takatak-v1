// Daily check: the prices shown on takatak.ca must equal the prices of the
// billing catalog where visitors pay. Reads the public catalog (no key, no
// account, no order). Exits 1 on any difference so the workflow alerts the owner.
import {
  comparePrices,
  sitePriceExpectations,
  type CatalogPrice,
} from "../src/lib/website/upmind-price-check";

const API = "https://api.upmind.io/api/basket/products";
const SITE = "https://takatak.ca";

async function readCatalogPrices(productId: string): Promise<CatalogPrice[] | null> {
  const response = await fetch(`${API}/${productId}?with=prices&currency_code=CAD`, {
    // The catalog finds the TAKATAK brand from the calling site, like the
    // widgets on takatak.ca do.
    headers: { Accept: "application/json", Origin: SITE, Referer: `${SITE}/` },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) return null;
  const body = (await response.json()) as { data?: { prices?: Array<{ billing_cycle_months?: number; price?: number }> } };
  const prices = body.data?.prices ?? [];
  return prices
    .filter((row) => typeof row.billing_cycle_months === "number" && typeof row.price === "number")
    .map((row) => ({ months: row.billing_cycle_months as number, price: row.price as number }));
}

async function main() {
  const expectations = sitePriceExpectations();
  const catalog: Record<string, CatalogPrice[] | null> = {};
  for (const id of new Set(expectations.map((row) => row.productId))) {
    catalog[id] = await readCatalogPrices(id).catch(() => null);
  }
  const findings = comparePrices(expectations, catalog);
  for (const row of findings) {
    const term = row.months === 1 ? "month" : `${row.months} months`;
    const catalogText = row.catalogPrice === null ? "not found" : `CA$${row.catalogPrice.toFixed(2)}`;
    console.log(`${row.ok ? "ok  " : "DIFF"} ${row.label} (${term}): site CA$${row.sitePrice.toFixed(2)} · billing ${catalogText}`);
  }
  const wrong = findings.filter((row) => !row.ok);
  if (wrong.length > 0) {
    console.error(
      `\n${wrong.length} price(s) differ between takatak.ca and the billing catalog. ` +
        "Customers pay the billing price: fix the product price in the billing admin, or the site price in src/lib/website/pricing.ts.",
    );
    process.exit(1);
  }
  console.log(`\nAll ${findings.length} prices match.`);
}

main().catch((error) => {
  console.error("Price check failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
