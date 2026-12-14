import type { Metadata } from "next";

import { MarketplaceSearchView } from "@/components/website/marketplace/MarketplaceSearchView";
import { loadPublicCatalogRows } from "@/lib/website/load-public-catalog";
import { MARKETPLACE_CATEGORIES } from "@/lib/website/marketplace-catalog";
import { resolveMarketplaceSearch } from "@/lib/website/marketplace-search";

export const metadata: Metadata = {
  title: "Recherche · Search marketplace",
  alternates: { canonical: "/marketplace/search" },
  robots: { index: false, follow: true },
};

export default async function MarketplaceSearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, rows] = await Promise.all([searchParams, loadPublicCatalogRows()]);
  return (
    <MarketplaceSearchView
      {...resolveMarketplaceSearch(params, rows)}
      categories={MARKETPLACE_CATEGORIES}
    />
  );
}
