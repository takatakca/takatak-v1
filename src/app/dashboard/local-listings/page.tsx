import { Camera, LineChart, MapPin, MessageSquare, Newspaper } from "lucide-react";
import { AccountText } from "@/components/dashboard/account-text";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { CitationCard } from "@/components/local-listings/citation-card";
import { LocalListingCard } from "@/components/local-listings/local-listing-card";
import { LocalListingsHeader } from "@/components/local-listings/local-listings-header";
import { LocalListingsKpiCard } from "@/components/local-listings/local-listings-kpi-card";
import { LocalSourceBanner } from "@/components/local-listings/source-banner";
import { ReviewCard } from "@/components/local-listings/review-card";
import { VisibilitySnapshotCard } from "@/components/local-listings/visibility-snapshot-card";
import { getListingCitationsData, getLocalListingsOverviewData } from "@/lib/local-listings/local-listings-data";
import { QuickLinks } from "@/components/dashboard/quick-links";
import { freshness, linkState } from "@/lib/local-listings/quality";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

const QUICK_ACTIONS = [
  { label: "Fiches · Listings", href: "/dashboard/local-listings/listings" },
  { label: "Citations", href: "/dashboard/local-listings/citations" },
  { label: "Avis · Reviews", href: "/dashboard/local-listings/reviews" },
  { label: "Visibilité · Visibility", href: "/dashboard/local-listings/visibility" },
  { label: "Demander à l’équipe · Ask the team", href: "/dashboard/support" },
];

export default async function LocalListingsOverviewPage() {
  const say = await accountSay();
  const data = await getLocalListingsOverviewData();
  const citations = await getListingCitationsData();
  const kpis = [
    { label: say("Fiches · Listings"), value: data.kpis.listings, icon: MapPin },
    { label: say("Citations"), value: data.kpis.citations, icon: Newspaper },
    { label: say("Avis · Reviews"), value: data.kpis.reviews, icon: MessageSquare },
    { label: say("Photos"), value: data.kpis.photos, icon: Camera },
    { label: say("Instantanés · Snapshots"), value: data.kpis.snapshots, icon: LineChart },
  ];
  const health = [
    { label: say("Total"), value: data.citationHealth.total },
    { label: say("Trouvées · Found"), value: data.citationHealth.foundInternal },
    { label: say("À mettre à jour · Needs update"), value: data.citationHealth.needsUpdate },
    { label: say("Manquantes · Missing"), value: data.citationHealth.missing },
  ];
  const averageCompleteness = data.listings.length
    ? Math.round(data.listings.reduce((sum, l) => sum + l.completeness, 0) / data.listings.length)
    : null;
  const quality = [
    { label: say("Complétude moyenne · Average completeness"), value: averageCompleteness === null ? "—" : `${averageCompleteness} %` },
    { label: say("Fiches à vérifier · Listings to check"), value: data.listings.filter((l) => ["stale", "never"].includes(freshness(l.lastCheckedAt))).length },
    { label: say("Sans catégorie · No category"), value: data.listings.filter((l) => !l.categoryKey).length },
    { label: say("Liens à corriger · Links to fix"), value: citations.citations.filter((c) => linkState(c.url) !== "ok").length },
  ];
  return (
    <div className="space-y-6">
      <LocalListingsHeader
        title={say("Fiches locales · Local listings")}
        subtitle={<AccountText text="Vos fiches d’entreprise, citations d’annuaires, avis et visibilité locale au même endroit · Your listings, citations, reviews and local visibility in one place." />}
      />

      <section aria-label={say("Local listings KPIs")}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {kpis.map((k) => <LocalListingsKpiCard key={k.label} label={k.label} value={k.value} icon={k.icon} />)}
        </div>
        <div className="mt-2"><LocalSourceBanner source={data.source} label={data.sourceLabel} /></div>
      </section>

      <Card>
        <CardHeader title={<AccountText text="Qualité des données · Data quality" />} subtitle={<AccountText text="Calculée à partir de vos fiches enregistrées ; aucun annuaire n’est consulté · Computed from your stored records; no directory is visited." />} />
        <CardBody className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {quality.map((q) => (
            <div key={q.label} className="rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2 text-center">
              <p className="text-lg font-semibold text-slate-900">{q.value}</p>
              <p className="text-[10px] text-slate-400">{q.label}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      <section className="space-y-3" aria-label={say("Listings")}>
        <h2 className="text-sm font-semibold text-slate-900">{say("État des fiches · Listing status")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {data.listings.map((l) => <LocalListingCard key={l.id} listing={l} />)}
        </div>
      </section>

      <Card>
        <CardHeader title={<AccountText text="Santé des citations · Citation health" />} subtitle={<AccountText text="Votre nom, adresse et téléphone concordent-ils d’un annuaire à l’autre · Whether your name, address and phone match across directories." />} />
        <CardBody className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {health.map((h) => (
            <div key={h.label} className="rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2 text-center">
              <p className="text-lg font-semibold text-slate-900">{h.value}</p>
              <p className="text-[10px] text-slate-400">{h.label}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      <section className="space-y-3" aria-label={say("Reviews")}>
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-900">{say("Suivi des avis · Review monitoring")}</h2>
          <Badge tone="muted">{say("Avis enregistrés · Stored reviews")}</Badge>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {data.reviews.map((r) => <ReviewCard key={r.id} review={r} />)}
        </div>
      </section>

      <section className="space-y-3" aria-label={say("Visibility")}>
        <h2 className="text-sm font-semibold text-slate-900">{say("Visibilité locale · Local visibility")}</h2>
        <p className="text-[11px] text-slate-400">{say("Instantanés enregistrés dans votre espace · Snapshots stored in your workspace.")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {data.snapshots.map((s) => <VisibilitySnapshotCard key={s.id} snapshot={s} />)}
        </div>
      </section>

      <section className="space-y-3" aria-label={say("Citations preview")}>
        <h2 className="text-sm font-semibold text-slate-900">{say("Citations")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {citations.citations.slice(0, 4).map((c) => <CitationCard key={c.id} citation={c} />)}
        </div>
      </section>

      <QuickLinks links={QUICK_ACTIONS} />
    </div>
  );
}
