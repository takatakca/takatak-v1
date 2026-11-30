import Link from "next/link";
import { AccountText } from "@/components/dashboard/account-text";
import { GrowthKpi } from "@/components/growth/growth-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { formatCad, type AdsSummary } from "@/lib/growth/ads-summary";

/** TAKATAK ADS results in the account's language (`fr` from the page). */
export function AdsSummaryCard({ summary, fr }: { summary: AdsSummary | null; fr: boolean }) {
  const lang = fr ? "fr" : "en";
  return (
    <Card>
      <CardHeader
        title={fr ? "TAKATAK ADS — résultats en direct" : "TAKATAK ADS — live results"}
        subtitle={<AccountText text="Les vrais chiffres de votre espace, aucun chiffre simulé · Real numbers from your workspace, no simulated figures." />}
        action={
          <Link href="/dashboard/advertising" className="text-xs font-medium text-indigo-600 hover:text-indigo-800">
            {fr ? "Ouvrir →" : "Open →"}
          </Link>
        }
      />
      <CardBody>
        {summary ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
            <GrowthKpi fr={fr} label="Campagnes · Campaigns" value={String(summary.campaigns)} />
            <GrowthKpi fr={fr} label="Dépensé · Spent" value={formatCad(summary.spentCents, lang)} hint={`${fr ? "sur" : "of"} ${formatCad(summary.budgetCents, lang)}`} />
            <GrowthKpi fr={fr} label="Impressions" value={summary.impressions.toLocaleString(fr ? "fr-CA" : "en-CA")} />
            <GrowthKpi fr={fr} label="Clics · Clicks" value={summary.clicks.toLocaleString(fr ? "fr-CA" : "en-CA")} />
            <GrowthKpi
              fr={fr}
              label="Taux de clics · CTR"
              value={summary.impressions ? ctr(summary.clicks / summary.impressions, fr) : "—"}
            />
            <GrowthKpi fr={fr} label="Prospects vérifiés · Verified leads" value={summary.leads.toLocaleString(fr ? "fr-CA" : "en-CA")} />
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            {fr
              ? "Choisissez un espace client avec TAKATAK ADS pour voir ici les résultats en direct."
              : "Select a client workspace with TAKATAK ADS access to see live results here."}
          </p>
        )}
      </CardBody>
    </Card>
  );
}

/** Click-through rate: "2,50 %" in French, "2.50%" in English. */
function ctr(rate: number, fr: boolean): string {
  const pct = (rate * 100).toFixed(2);
  return fr ? `${pct.replace(".", ",")} %` : `${pct}%`;
}
