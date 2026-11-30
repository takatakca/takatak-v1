import { ConnectorGrid } from "@/components/growth/connector-card";
import { GrowthHeader, HonestyNote } from "@/components/growth/growth-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { bi } from "@/lib/growth/growth-fr";
import type { ConnectorStatus } from "@/lib/growth/types";

/**
 * Module page whose data comes entirely from external providers not yet wired.
 * Texts are "français · English" pairs shown in the account's language (`fr`).
 */
export function ProviderGatedModule({
  title,
  description,
  features,
  connectors,
  showSetupDetails,
  emptyTitle,
  emptyBody,
  fr,
}: {
  title: string;
  description: string;
  features: Array<{ name: string; detail: string }>;
  connectors: ConnectorStatus[];
  showSetupDetails: boolean;
  emptyTitle: string;
  emptyBody: string;
  fr: boolean;
}) {
  const ready = connectors.some((c) => c.state === "configured_untested" || c.state === "built_in");
  return (
    <div className="space-y-6">
      <GrowthHeader
        fr={fr}
        title={title}
        description={description}
        badges={[ready ? { label: "Accès du fournisseur posés · Provider credentials set", tone: "accent" } : { label: "En attente du fournisseur · Awaiting provider", tone: "warning" }]}
      />

      <Card>
        <CardHeader title={bi(emptyTitle, fr)} subtitle={bi("Aucune donnée n’est affichée avant qu’un fournisseur renvoie de vrais résultats. · No data is shown until a provider returns real results.", fr)} />
        <CardBody>
          <p className="text-sm text-slate-600">{bi(emptyBody, fr)}</p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={bi("Ce que ce module apporte · What this module delivers", fr)} />
        <CardBody className="grid gap-2 sm:grid-cols-2">
          {features.map((f) => (
            <div key={f.name} className="rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2">
              <p className="text-xs font-semibold text-slate-800">{bi(f.name, fr)}</p>
              <p className="mt-0.5 text-xs text-slate-500">{bi(f.detail, fr)}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">{bi("Fournisseurs de données · Data providers", fr)}</h2>
        <ConnectorGrid fr={fr} connectors={connectors} showSetupDetails={showSetupDetails} />
        <HonestyNote>{bi("Rien sur cette page n’est estimé ni simulé. Chaque fournisseur s’active après un appel d’API vérifié, avec ses accès. · Nothing on this page is estimated or simulated. Each provider activates after a verified, credentialed API call.", fr)}</HonestyNote>
      </section>
    </div>
  );
}
