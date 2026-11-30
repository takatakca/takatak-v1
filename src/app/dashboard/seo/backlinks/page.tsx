import { ProviderGatedModule } from "@/components/growth/provider-gated-module";
import { requireGrowthAccess } from "@/lib/growth/access";
import { getConnectorStatusMap } from "@/lib/growth/status";
import { growthReadsFrench } from "@/lib/growth/language";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function SeoBacklinksPage() {
  const { access, showSetupDetails } = await requireGrowthAccess("/dashboard/seo/backlinks");
  // The account's language (Account settings › Preferences): one language on the page.
  const fr = await growthReadsFrench(access);
  const say = await accountSay();
  const map = getConnectorStatusMap();
  const connectors = ["ahrefs", "semrush", "dataforseo"].flatMap((k) => map.get(k) ?? []);
  return (
    <ProviderGatedModule
      fr={fr}
      title={say("Liens entrants · Backlinks")}
      description={say("Voyez qui pointe vers chaque site client, repérez tôt les liens perdus et trouvez des occasions de liens chez les concurrents. · See who links to each client site, catch lost links early and find link-building opportunities from competitors.")}
      emptyTitle={say("Aucune donnée de liens entrants pour l’instant · No backlink data yet")}
      emptyBody={say("Branchez Ahrefs, Semrush ou DataForSEO pour charger les domaines référents, les ancres et l’historique des liens gagnés et perdus. · Connect Ahrefs, Semrush or DataForSEO to load referring domains, anchors and new/lost link history.")}
      features={[
        { name: "Domaines référents · Referring domains", detail: "Chaque site qui pointe vers vous, avec son autorité et sa date de découverte. · Every site linking in, with authority and first-seen date." },
        { name: "Liens gagnés et perdus · New & lost links", detail: "Alertes chaque semaine quand des liens importants apparaissent ou disparaissent. · Weekly alerts when important links appear or disappear." },
        { name: "Textes d’ancrage · Anchor text mix", detail: "Repérez les ancres sur-optimisées ou douteuses. · Spot over-optimized or spammy anchor patterns." },
        { name: "Écart de liens avec les concurrents · Competitor link gap", detail: "Les sites qui pointent vers vos concurrents, mais pas vers vous. · Sites linking to competitors but not to the client." },
        { name: "Liens de citations · Citation links", detail: "Les liens d’annuaires et de fiches, partagés avec Fiches locales. · Directory and listing links shared with Local Listings." },
        { name: "Surveillance des liens toxiques · Toxic link watch", detail: "Signale les domaines à risque avant qu’ils nuisent au classement. · Flag risky domains before they hurt rankings." },
      ]}
      connectors={connectors}
      showSetupDetails={showSetupDetails}
    />
  );
}
