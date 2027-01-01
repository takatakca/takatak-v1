import Link from "next/link";
import { AccountText } from "@/components/dashboard/account-text";
import { VisibilitySnapshotCard } from "@/components/local-listings/visibility-snapshot-card";
import { LocalListingsEmptyState } from "@/components/local-listings/local-listings-empty-state";
import { LocalListingsHeader } from "@/components/local-listings/local-listings-header";
import { LocalSourceBanner } from "@/components/local-listings/source-banner";
import { FIELD_LABELS, FRESHNESS_LABELS, freshness } from "@/lib/local-listings/quality";
import { getLocalListingsData, getLocalVisibilityData } from "@/lib/local-listings/local-listings-data";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function VisibilityPage() {
  const say = await accountSay();
  const [data, listingData] = await Promise.all([getLocalVisibilityData(), getLocalListingsData()]);
  const listings = [...listingData.listings].sort((a, b) => a.completeness - b.completeness);
  return (
    <div className="space-y-5">
      <LocalListingsHeader
        title={say("Visibilité · Visibility")}
        subtitle={say("Des relevés de la visibilité locale de votre entreprise, tirés des dossiers que l’équipe TAKATAK tient pour vous · Snapshots of your local visibility.")}
      />
      <LocalSourceBanner source={data.source} label={data.sourceLabel} />
      {listings.length ? (
        <section className="space-y-2" aria-label={say("Qualité par fiche · Quality by listing")}>
          <h2 className="text-sm font-semibold text-slate-900">{say("Qualité par fiche · Quality by listing")}</h2>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {listings.map((l) => (
              <li key={l.id} className="space-y-1 px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{l.name}</span>
                  <span className="text-slate-500">
                    {l.completeness} % · <AccountText text={FRESHNESS_LABELS[freshness(l.lastCheckedAt)]} />
                  </span>
                </div>
                {l.missingFields.length ? (
                  <p className="text-slate-400">
                    <AccountText text="À ajouter : · To add:" />{" "}
                    {l.missingFields.map((field, index) => (
                      <span key={field}>{index ? ", " : ""}<AccountText text={FIELD_LABELS[field]} /></span>
                    ))}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
          <Link href="/dashboard/local-listings/listings?filter=incomplete" className="text-xs text-blue-700 underline">
            {say("Voir les fiches incomplètes · See incomplete listings")}
          </Link>
        </section>
      ) : null}
      {data.snapshots.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.snapshots.map((s) => <VisibilitySnapshotCard key={s.id} snapshot={s} />)}
        </div>
      ) : (
        <LocalListingsEmptyState title={say("Aucun relevé pour l’instant · No snapshots yet")} description={say("Les relevés de visibilité paraissent ici · Visibility snapshots appear here.")} />
      )}
    </div>
  );
}
