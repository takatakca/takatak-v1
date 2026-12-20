import { ConnectorGrid } from "@/components/growth/connector-card";
import { GrowthHeader, GrowthKpi, HonestyNote } from "@/components/growth/growth-header";
import { requireGrowthAccess } from "@/lib/growth/access";
import { CONNECTOR_CATEGORY_LABELS, CONNECTOR_CATEGORY_ORDER } from "@/lib/growth/connectors";
import { getConnectorStatuses } from "@/lib/growth/status";
import { growthFr } from "@/lib/growth/growth-fr";
import { growthReadsFrench } from "@/lib/growth/language";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function ConnectorsPage() {
  const say = await accountSay();
  const { access, showSetupDetails } = await requireGrowthAccess("/dashboard/growth/connectors");
  // The account's language (Account settings › Preferences): one language on the page.
  const fr = await growthReadsFrench(access);
  const connectors = getConnectorStatuses();
  const count = (state: string) => connectors.filter((c) => c.state === state).length;

  return (
    <div className="space-y-6">
      <GrowthHeader
        fr={fr}
        title={say("Connecteurs · Connectors")}
        description={say("Chaque plateforme externe que TAKATAK branche : domaines, réseaux sociaux, statistiques, publicités, avis, fiches, messagerie, SEO, prospects et paiements. Branchez vos comptes depuis chaque carte. · Every outside platform TAKATAK plugs into: domains, social, analytics, ads, reviews, listings, messaging, SEO, leads and payments. Connect your accounts from each card.")}
      />
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <GrowthKpi fr={fr} label={say("Intégrés · Built in")} value={String(count("built_in"))} />
        <GrowthKpi fr={fr} label={say("Clés posées · Credentials set")} value={String(count("configured_untested"))} hint={say("À confirmer par un appel réel · Untested until a real API call succeeds")} />
        <GrowthKpi fr={fr} label={say("À brancher · To connect")} value={String(count("not_configured") + count("planned"))} />
      </section>
      <HonestyNote>
        {growthFr("Status is based on server credentials only. No connector is ever labelled “connected” until a real, documented API call succeeds.", fr)}
        {showSetupDetails ? growthFr(" Missing environment variable names are shown to platform operators only.", fr) : ""}
      </HonestyNote>
      {CONNECTOR_CATEGORY_ORDER.map((category) => {
        const items = connectors.filter((c) => c.category === category);
        if (items.length === 0) return null;
        return (
          <section key={category} className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">{growthFr(CONNECTOR_CATEGORY_LABELS[category], fr)}</h2>
            <ConnectorGrid connectors={items} showSetupDetails={showSetupDetails} fr={fr} />
          </section>
        );
      })}
    </div>
  );
}
