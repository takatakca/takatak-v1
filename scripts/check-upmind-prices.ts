// Daily check: the prices shown on takatak.ca must equal the prices of the
// billing catalog where visitors pay. Reads the public catalog (no key, no
// account, no order). Exits 1 on any difference so the workflow alerts the owner.
import {
  compareCardText,
  compareDomainFrom,
  comparePrices,
  sitePriceExpectations,
  UPMIND_DOMAIN_PRODUCTS,
  type CatalogPrice,
} from "../src/lib/website/upmind-price-check";

const API = "https://api.upmind.io/api/basket/products";
const SITE = "https://takatak.ca";

type CatalogProduct = { prices: CatalogPrice[]; cardText: string | null };

async function readCatalogProduct(productId: string): Promise<CatalogProduct | null> {
  const response = await fetch(`${API}/${productId}?with=prices&currency_code=CAD`, {
    // The catalog finds the TAKATAK brand from the calling site, like the
    // widgets on takatak.ca do.
    headers: { Accept: "application/json", Origin: SITE, Referer: `${SITE}/` },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) return null;
  const body = (await response.json()) as {
    data?: { short_description?: string | null; prices?: Array<{ billing_cycle_months?: number; price?: number }> };
  };
  const prices = (body.data?.prices ?? [])
    .filter((row) => typeof row.billing_cycle_months === "number" && typeof row.price === "number")
    .map((row) => ({ months: row.billing_cycle_months as number, price: row.price as number }));
  const cardText = typeof body.data?.short_description === "string" ? body.data.short_description : null;
  return { prices, cardText };
}

async function main() {
  const expectations = sitePriceExpectations();
  const catalog: Record<string, CatalogPrice[] | null> = {};
  const cardTexts: Record<string, string | null> = {};
  for (const id of new Set([...expectations.map((row) => row.productId), ...UPMIND_DOMAIN_PRODUCTS.map((row) => row.id)])) {
    const product = await readCatalogProduct(id).catch(() => null);
    catalog[id] = product?.prices ?? null;
    cardTexts[id] = product?.cardText ?? null;
  }
  const findings = comparePrices(expectations, catalog);
  for (const row of findings) {
    const term = row.months === 1 ? "month" : `${row.months} months`;
    const catalogText = row.catalogPrice === null ? "not found" : `CA$${row.catalogPrice.toFixed(2)}`;
    console.log(`${row.ok ? "ok  " : "DIFF"} ${row.label} (${term}): site CA$${row.sitePrice.toFixed(2)} · billing ${catalogText}`);
  }
  const domainFrom = compareDomainFrom(catalog);
  const lowestText = domainFrom.lowestPrice === null ? "not found" : `CA$${domainFrom.lowestPrice.toFixed(2)} (.${domainFrom.lowestTld})`;
  console.log(`${domainFrom.ok ? "ok  " : "DIFF"} Domain "from" price (12 months): site CA$${domainFrom.sitePrice.toFixed(2)} · lowest billing ${lowestText}`);
  const cards = compareCardText(cardTexts);
  for (const row of cards) {
    console.log(`${row.ok ? "ok  " : "DIFF"} ${row.label} card text (features shown on /checkout)`);
  }
  const changedCards = cards.filter((row) => !row.ok);
  if (changedCards.length > 0) {
    console.error(
      `\n${changedCards.length} plan card text(s) changed in the billing catalog. ` +
        "Update the French and English features in src/lib/website/upmind-plan-copy.ts (and its `source`) so /checkout shows the new text.",
    );
  }
  const wrong = [...findings.filter((row) => !row.ok), ...(domainFrom.ok ? [] : [domainFrom])];
  if (wrong.length > 0) {
    console.error(
      `\n${wrong.length} price(s) differ between takatak.ca and the billing catalog. ` +
        "Customers pay the billing price: fix the product price in the billing admin, or the site price in src/lib/website/pricing.ts.",
    );
  }
  if (wrong.length > 0 || changedCards.length > 0) process.exit(1);
  console.log(`\nAll ${findings.length} prices and ${cards.length} plan card texts match.`);
}

main().catch((error) => {
  console.error("Price check failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
