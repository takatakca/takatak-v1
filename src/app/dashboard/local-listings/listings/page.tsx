import { LocalListingCard } from "@/components/local-listings/local-listing-card";
import { LocalListingsEmptyState } from "@/components/local-listings/local-listings-empty-state";
import { LocalListingsHeader } from "@/components/local-listings/local-listings-header";
import { LocalSourceBanner } from "@/components/local-listings/source-banner";
import { getLocalListingsData } from "@/lib/local-listings/local-listings-data";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function ListingsPage() {
  const say = await accountSay();
  const data = await getLocalListingsData();
  return (
    <div className="space-y-5">
      <LocalListingsHeader
        title={say("Fiches · Listings")}
        subtitle={say("Vos fiches d’entreprise par plateforme, et si votre nom, votre adresse et votre téléphone sont prêts. Pour modifier une fiche, écrivez à l’équipe. · Your business listings by platform, and whether your name, address and phone are ready. To change a listing, ask the team.")}
      />
      <LocalSourceBanner source={data.source} label={data.sourceLabel} />
      {data.listings.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.listings.map((l) => <LocalListingCard key={l.id} listing={l} />)}
        </div>
      ) : (
        <LocalListingsEmptyState title={say("Aucune fiche pour l’instant · No listings yet")} description={say("Les fiches d’entreprise suivies s’affichent ici. · Tracked business listings appear here.")} />
      )}
    </div>
  );
}
