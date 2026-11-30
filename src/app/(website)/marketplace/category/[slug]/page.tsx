import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CategoryResults } from "@/components/website/marketplace/category-results";
import { pricePackagesFromCatalog } from "@/lib/website/catalog-prices";
import { loadPublicCatalogRows } from "@/lib/website/load-public-catalog";
import {
  getMarketplaceCategory,
  getMarketplacePackages,
  MARKETPLACE_CATEGORIES,
} from "@/lib/website/marketplace-catalog";
import { categoryName } from "@/lib/website/marketplace-i18n";

export function generateStaticParams() {
  return MARKETPLACE_CATEGORIES.map(
    (category) => ({
      slug: category.slug,
    }),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{
    slug: string;
  }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const category =
    getMarketplaceCategory(slug);

  if (!category) {
    return {
      title: "Category not found",
    };
  }

  return {
    title: (() => {
      const fr = categoryName(category.slug, category.name, "fr");
      return fr === category.name
        ? `${category.name} — Place de marché · Marketplace`
        : `${fr} · ${category.name} — Place de marché · Marketplace`;
    })(),
    description: `Parcourez les forfaits ${categoryName(category.slug, category.name, "fr").toLowerCase()} de la place de marché TAKATAK : prix affichés, livraison et révisions incluses.`,
    alternates: { canonical: `/marketplace/category/${category.slug}` },
  };
}

export default async function MarketplaceCategoryPage({
  params,
}: {
  params: Promise<{
    slug: string;
  }>;
}) {
  const { slug } = await params;

  const category =
    getMarketplaceCategory(slug);

  if (!category) {
    notFound();
  }

  const packages = pricePackagesFromCatalog(
    getMarketplacePackages(slug),
    await loadPublicCatalogRows(),
  );

  return (
    <CategoryResults
      category={category}
      packages={packages}
    />
  );
}