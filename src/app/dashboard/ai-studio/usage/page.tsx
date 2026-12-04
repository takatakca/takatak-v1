import Link from "next/link";
import { AccountText } from "@/components/dashboard/account-text";

import { AiHeader } from "@/components/ai-studio/ai-header";
import { AiSourceBanner } from "@/components/ai-studio/ai-source-banner";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { actionLabel, estimateCadCents, formatCad, getAiUsageData, reasonLabel, starterPackRateLabel } from "@/lib/ai/usage";
import { getAccountLanguage } from "@/lib/dashboard/account-language";
import { takbotActionLabel, takbotModuleLabel } from "@/lib/takbot/catalog";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const say = await accountSay();
  return { title: say("Utilisation et coût · Usage and cost"), robots: { index: false, follow: false } };
}

export default async function AiUsagePage() {
  const say = await accountSay();
  const data = await getAiUsageData();
  const lang = await getAccountLanguage();
  const rate = starterPackRateLabel();

  return (
    <div className="space-y-5">
      <AiHeader
        title={say("Utilisation et coût · Usage and cost")}
        subtitle={`Solde de crédits de cet espace et coût estimé au tarif publié du forfait Starter (${rate}). Ceci n'est pas une facture.`}
        badges={[{ label: "Crédits" }]}
        actions={
          <Link href="/dashboard/ai-studio/saved" className="text-sm font-medium text-indigo-700 hover:text-indigo-500">
            Brouillons
          </Link>
        }
      />
      <p className="text-xs text-slate-500">
        <AccountText text="Solde de crédits de cet espace et estimation au tarif publié du forfait Starter. Ce n’est pas une facture. · Credit balance for this workspace and an estimate at the published Starter pack rate. This is not an invoice." />
      </p>
      <AiSourceBanner source={data.source === "database" ? "database" : "unavailable"} label={data.label} />

      {data.source === "database" ? (
        <section className="grid gap-3 sm:grid-cols-3" aria-label={say("Soldes · Balances")}>
          <Card>
            <CardBody>
              <p className="text-xs font-medium text-slate-500">{say("Solde · Balance")}</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{data.balance}{" "}{say("crédits · credits")}</p>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <p className="text-xs font-medium text-slate-500">{say("Utilisés ce mois · Used this month")}</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{data.spentThisMonth}{" "}{say("crédits · credits")}</p>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <p className="text-xs font-medium text-slate-500">{say("Coût estimé · Estimated cost")}</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{formatCad(data.estimatedCadCents ?? 0, lang)}</p>
            </CardBody>
          </Card>
        </section>
      ) : (
        <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          {data.source === "selection_required"
            ? say("Sélectionnez un espace client pour voir son solde. Les tarifs ci-dessous sont le catalogue, pas une dépense. · Select a client workspace to see its balance. The prices below are the catalogue, not a charge.")
            : say("Le solde de cet espace n'est pas disponible. Les tarifs ci-dessous restent le catalogue publié. · This workspace’s balance is not available. The prices below are still the published catalogue.")}
        </p>
      )}

      <Card>
        <CardHeader title={say("Mouvements récents · Recent activity")} subtitle={say("Les 25 dernières écritures de cet espace. · The last 25 entries of this workspace.")} />
        <CardBody className="space-y-2">
          {data.entries.length ? (
            data.entries.map((entry) => (
              <div key={entry.id} className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2 last:border-0">
                <div>
                  <p className="text-xs font-medium text-slate-800">
                    {reasonLabel(entry.reason)} · {actionLabel(entry.actionKey, data.actions, lang)}
                  </p>
                  <p className="text-[11px] text-slate-400">{entry.createdAt}</p>
                </div>
                <p className="text-xs font-medium text-slate-700">
                  {entry.delta > 0 ? `+${entry.delta}` : entry.delta}{" · "}{say(`solde ${entry.balanceAfter} · balance ${entry.balanceAfter}`)}
                </p>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-500">{say("Aucune écriture de crédit pour cet affichage. · No credit entry for this view.")}</p>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={say("Tarifs des actions · Action prices")} subtitle={`Estimation au forfait Starter (${rate}).`} />
        <CardBody className="space-y-2">
          {data.actions.map((action) => (
            <div key={action.key} className="flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-700">
                {takbotActionLabel(action, lang)} <span className="text-slate-400">· {takbotModuleLabel(action.module, lang)}</span>
              </span>
              <span className="font-medium text-slate-900">
                {action.credits}{" "}{say("crédit · credit")}{action.credits > 1 ? "s" : ""} · {formatCad(estimateCadCents(action.credits), lang)}
              </span>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
