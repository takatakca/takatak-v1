import { LocalListingCard } from "@/components/local-listings/local-listing-card";
import { LocalListingsEmptyState } from "@/components/local-listings/local-listings-empty-state";
import { LocalListingsHeader } from "@/components/local-listings/local-listings-header";
import { LocalSourceBanner } from "@/components/local-listings/source-banner";
import { getLocalListingsData } from "@/lib/local-listings/local-listings-data";
import { sameNameListingIds } from "@/lib/local-listings/quality";
import { exportListingQualityCsv } from "@/lib/local-listings/quality-export";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function ListingsPage() {
  const say = await accountSay();
  const data = await getLocalListingsData();
  const sameName = sameNameListingIds(data.listings);
  // Lowest completeness first: what to fix is at the top.
  const listings = [...data.listings].sort((a, b) => a.completeness - b.completeness);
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
        <div className="grid gap-3 sm:grid-cols-2">
          {listings.map((l) => <LocalListingCard key={l.id} listing={l} />)}
        </div>
      ) : (
        <LocalListingsEmptyState title={say("Aucune fiche pour l’instant · No listings yet")} description={say("Les fiches d’entreprise suivies s’affichent ici. · Tracked business listings appear here.")} />
      )}
    </div>
  );
}
