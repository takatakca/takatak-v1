import type { Metadata } from "next";

import { SiteSearchView } from "@/components/website/search/site-search-view";
import { PUBLIC_SERVICE_FR, PUBLIC_SERVICES } from "@/lib/website/public-services";
import { foldSearchText, searchMarketplacePackages } from "@/lib/website/marketplace-catalog";

export const metadata: Metadata = {
  title: "Rechercher · Search",
  alternates: { canonical: "/search" },
  robots: { index: false, follow: true },
};

function readValue(
  value: string | string[] | undefined,
): string {
  return Array.isArray(value)
    ? value[0] ?? ""
    : value ?? "";
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<
    Record<
      string,
      string | string[] | undefined
    >
  >;
}) {
  const resolved = await searchParams;
  const query = readValue(resolved.q);
  const folded = foldSearchText(query.trim());

  const packages = searchMarketplacePackages(query);

  // A service matches in French or in English, accents or not.
  const services = PUBLIC_SERVICES.filter((service) => {
    if (!folded) return true;
    const french = PUBLIC_SERVICE_FR[service.slug];
    const haystack = foldSearchText(
      [service.title, service.shortDescription, service.longDescription, french?.title ?? "", french?.shortDescription ?? ""].join(" "),
    );
    return haystack.includes(folded);
  });

  return (
    <SiteSearchView
      query={query}
      packages={packages}
      services={services}
      wantsDomain={folded.includes("domain")}
      wantsHosting={folded.includes("hosting") || folded.includes("hebergement")}
    />
  );
}
