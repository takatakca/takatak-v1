import { pricePackagesFromCatalog, type CatalogPriceRow } from "./catalog-prices";
import { searchMarketplacePackages, shortestDelivery, startingPriceCents } from "./marketplace-catalog";
import { getMarketplaceGroup, selectGroupPackages } from "./marketplace-groups";

type SearchParams = Record<string, string | string[] | undefined>;

function readValue(value: SearchParams[string]): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** Resolve the same group membership as the previews, intersected with the text and category filters. */
export function resolveMarketplaceSearch(params: SearchParams, rows: readonly CatalogPriceRow[]) {
  const query = readValue(params.q);
  const category = readValue(params.category);
  const sort = readValue(params.sort) || "recommended";
  const slug = readValue(params.group).trim();
  const group = getMarketplaceGroup(slug);
  const matches = searchMarketplacePackages(query, category || undefined);
  const candidates = group ? selectGroupPackages(group, matches) : slug ? [] : matches;

  // Apply database prices before sorting, as these are also the prices on each package page.
  const results = pricePackagesFromCatalog(candidates, rows);
  if (sort === "price_asc") {
    results.sort((a, b) => startingPriceCents(a) - startingPriceCents(b));
  } else if (sort === "price_desc") {
    results.sort((a, b) => startingPriceCents(b) - startingPriceCents(a));
  } else if (sort === "delivery") {
    results.sort((a, b) => shortestDelivery(a) - shortestDelivery(b));
  }

  return {
    query,
    category,
    sort,
    group: group ? { slug: group.slug, label: group.label } : null,
    unknownGroup: Boolean(slug && !group),
    results,
  };
}
