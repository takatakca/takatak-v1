import { AdsCampaignControls } from "@/components/ads/ads-campaign-controls";
import { AdsCampaignCreator } from "@/components/ads/ads-campaign-creator";
import { adsSubscriptionAllows } from "@/lib/ads/subscription-policy";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { getAdsWorkspaceSnapshot } from "@/lib/ads/management-service";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

function money(cents: number): string {
  return new Intl.NumberFormat("fr-CA", {
    style: "currency",
    currency: "CAD",
  }).format(cents / 100);
}

export default async function AdvertisingPage() {
  const say = await accountSay();
  const access = await requireWorkspacePermission(
    "view_ads",
    "/dashboard/advertising",
  );
  const data = await getAdsWorkspaceSnapshot(access.activeClientId);
  const canCreateAds = hasEffectivePermission(access, "manage_ads");
  const allowedScopes: Array<"single_site" | "local_network" | "max_lead_pro"> = [];
  if (data.subscription) {
    if (adsSubscriptionAllows(data.subscription, "single_site_campaigns")) {
      allowedScopes.push("single_site");
    }
    if (adsSubscriptionAllows(data.subscription, "network_campaigns")) {
      allowedScopes.push("local_network");
    }
    if (adsSubscriptionAllows(data.subscription, "max_lead_pro")) {
      allowedScopes.push("max_lead_pro");
    }
  }

  const plan =
    data.subscription?.planName ??
    data.subscription?.planCode ??
    "Aucun abonnement TAKATAK ADS";

  const kpis = [
    ["Campagnes", String(data.totals.campaigns)],
    ["Budget total", money(data.totals.budgetCents)],
    ["Dépensé", money(data.totals.spentCents)],
    ["Impressions", data.totals.impressions.toLocaleString("fr-CA")],
    ["Clics", data.totals.clicks.toLocaleString("fr-CA")],
    ["Leads vérifiés", data.totals.leads.toLocaleString("fr-CA")],
  ] as const;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">
          {say("GROUPE TAKATAK")}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950">
          {say("TAKATAK ADS")}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          {say("Réseau publicitaire local propriétaire : inventaire TAKATAK, ciblage contextuel/local, créatifs Local Lab et attribution FLEXS. · Proprietary local ad network: TAKATAK inventory, contextual/local targeting, Local Lab creatives and FLEXS attribution.")}
        </p>
      </div>

      <div className="rounded-2xl border border-indigo-200 bg-indigo-50 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
          {say("Plan actuel · Current plan")}
        </p>
        <p className="mt-1 text-lg font-semibold text-indigo-950">{plan}</p>
        <p className="mt-1 text-sm text-indigo-800">
          {say("Les campagnes ne sont diffusées que lorsque l’abonnement, le créatif, le budget, le placement et les règles de ciblage sont tous valides. · Campaigns run only when the subscription, creative, budget, placement and targeting rules are all valid.")}
        </p>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map(([label, value]) => (
          <Card key={label}>
            <CardBody>
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className="mt-2 text-xl font-bold text-slate-950">{value}</p>
            </CardBody>
          </Card>
        ))}
      </section>

      {canCreateAds ? (
        <Card>
          <CardHeader
            title={say("Nouvelle campagne · New campaign")}
            subtitle={say("Créez un brouillon dans votre espace client, sans activer de diffusion ni prélever de paiement. · Create a draft in your client workspace, without starting delivery or taking payment.")}
          />
          <CardBody>
            <AdsCampaignCreator
              scopes={allowedScopes}
              publishers={data.publishers.map((publisher) => ({
                id: publisher.id,
                name: publisher.name,
                placements: publisher.placements.map((placement) => ({
                  id: placement.id,
                  code: placement.code,
                  name: placement.name,
                })),
              }))}
            />
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader
          title={say("Campagnes · Campaigns")}
          subtitle={say("Données réelles du workspace actif — aucun chiffre simulé. · Real data from the active workspace — no simulated figures.")}
        />
        <CardBody className="p-0">
          {data.campaigns.length === 0 ? (
            <div className="px-5 py-8 text-sm text-slate-500">
              {say("Aucune campagne TAKATAK ADS pour ce workspace. · No TAKATAK ADS campaign for this workspace.")}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.campaigns.map((campaign) => (
                <div
                  key={campaign.id}
                  className="grid gap-2 px-5 py-4 sm:grid-cols-[1.6fr_1fr_1fr_1fr]"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {campaign.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {campaign.businessBrand?.name ?? say("Workspace")} ·{" "}
                      {campaign.scope}
                    </p>
                  </div>
                  <div className="text-sm text-slate-600">
                    {campaign.status}
                  </div>
                  <div className="text-sm text-slate-600">
                    {money(campaign.spentCents)} / {money(campaign.budgetCents)}
                  </div>
                  <div className="text-sm text-slate-600">
                    {campaign._count.events.toLocaleString("fr-CA")}{" "}{say("événements · events")}
                  </div>
                  {canCreateAds ? (
                    <AdsCampaignControls
                      campaignId={campaign.id}
                      status={campaign.status}
                      creatives={campaign.creatives}
                    />
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title={say("Inventaire disponible · Available inventory")}
          subtitle={say("Publishers et placements actuellement enregistrés dans TAKATAK ADS. · Publishers and placements currently saved in TAKATAK ADS.")}
        />
        <CardBody className="space-y-4">
          {data.publishers.length === 0 ? (
            <p className="text-sm text-slate-500">
              {say("Aucun publisher n’est encore enregistré. Exécuter le seed AHMV après la migration ADS. · No publisher is saved yet.")}
            </p>
          ) : (
            data.publishers.map((publisher) => (
              <div key={publisher.id}>
                <p className="text-sm font-semibold text-slate-900">
                  {publisher.name} · {publisher.domain}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {publisher.placements.map((placement) => placement.code).join(" · ")}
                </p>
              </div>
            ))
          )}
        </CardBody>
      </Card>

      <p className="text-xs leading-5 text-slate-500">
        {say("Les comparaisons de performance comme « 30 % moins cher » ou « 80 % plus efficace » restent désactivées comme affirmations commerciales tant que les données mesurées TAKATAK ne les démontrent pas. · Performance comparisons such as “30% cheaper” or “80% more effective” stay off as sales claims until measured TAKATAK data proves them.")}
      </p>
    </div>
  );
}
