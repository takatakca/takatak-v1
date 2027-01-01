import { LocalListingCard } from "@/components/local-listings/local-listing-card";
import { LocalListingsEmptyState } from "@/components/local-listings/local-listings-empty-state";
import { LocalListingsHeader } from "@/components/local-listings/local-listings-header";
import { LocalSourceBanner } from "@/components/local-listings/source-banner";
import { getLocalListingsData } from "@/lib/local-listings/local-listings-data";
import Link from "next/link";
import { LISTING_FILTER_LABELS, matchesListingFilter, readListingFilter, sameNameListingIds, type ListingFilter } from "@/lib/local-listings/quality";
import { exportListingQualityCsv } from "@/lib/local-listings/quality-export";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function ListingsPage({ searchParams }: { searchParams: Promise<{ filter?: string | string[] }> }) {
  const filter = readListingFilter((await searchParams).filter);
  const say = await accountSay();
  const data = await getLocalListingsData();
  const sameName = sameNameListingIds(data.listings);
  // Lowest completeness first: what to fix is at the top.
  const listings = [...data.listings].sort((a, b) => a.completeness - b.completeness);
  const shown = listings.filter((l) => matchesListingFilter(l, filter));
  const filters: Array<[ListingFilter | null, string]> = [
    [null, "Toutes · All"],
    ...(Object.entries(LISTING_FILTER_LABELS) as Array<[ListingFilter, string]>),
  ];
  return (
    <div className="space-y-5">
      <LocalListingsHeader
        title={say("Fiches · Listings")}
        subtitle={say("Vos fiches d’entreprise par plateforme, et si votre nom, votre adresse et votre téléphone sont prêts. Pour modifier une fiche, écrivez à l’équipe. · Your business listings by platform, and whether your name, address and phone are ready. To change a listing, ask the team.")}
      />
      <LocalSourceBanner source={data.source} label={data.sourceLabel} />
      {data.listings.length ? (
        <a
          className="inline-flex rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          href={`data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFF" + exportListingQualityCsv(listings))}`}
          download="takatak-listing-quality.csv"
        >
          {say("Télécharger les corrections à faire (CSV) · Download fixes to make (CSV)")}
        </a>
      ) : null}
      {sameName.size ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          {say("Des fiches portent le même nom dans la même ville. À vérifier : rien n’est fusionné ni supprimé. · Some listings share a name in the same city. Please check: nothing is merged or deleted.")} ({sameName.size})
        </p>
      ) : null}
      {data.listings.length ? (
        <nav className="flex flex-wrap gap-2 text-xs" aria-label={say("Filtres · Filters")}>
          {filters.map(([key, label]) => (
            <Link
              key={key ?? "all"}
              href={key ? `/dashboard/local-listings/listings?filter=${key}` : "/dashboard/local-listings/listings"}
              aria-current={filter === key ? "page" : undefined}
              className={`rounded-full border px-3 py-1 ${filter === key ? "border-blue-700 bg-blue-700 text-white" : "border-slate-200 text-slate-600"}`}
            >
              {say(label)} ({listings.filter((l) => matchesListingFilter(l, key)).length})
            </Link>
          ))}
        </nav>
      ) : null}
      {data.listings.length && !shown.length ? (
        <p className="text-xs text-slate-500">{say("Aucune fiche dans ce filtre. · No listing matches this filter.")}</p>
      ) : null}
      {data.listings.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {shown.map((l) => <LocalListingCard key={l.id} listing={l} />)}
        </div>
      ) : (
        <LocalListingsEmptyState title={say("Aucune fiche pour l’instant · No listings yet")} description={say("Les fiches d’entreprise suivies s’affichent ici. · Tracked business listings appear here.")} />
      )}
    </div>
  );
}
