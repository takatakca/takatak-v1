import { Server } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/saas/empty-state";
import { Badge } from "@/components/ui/badge";
import { accountSay } from "@/lib/dashboard/account-language";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { webToneForStatus } from "@/lib/web-hosting/status";
import { getHostingServicesData } from "@/lib/web-hosting/web-hosting-data";

export const dynamic = "force-dynamic";

export default async function HostingServersPage() {
  const access = await requireWorkspacePermission("view_dashboard", "/dashboard/hosting/servers");
  const [say, restriction] = await Promise.all([accountSay(), loadBrandRestriction(access)]);
  const hosting = await getHostingServicesData(access, restriction);
  const statuses: Record<string, string> = {
    healthy: say("Opérationnel · Healthy"),
    warning: say("Avertissement · Warning"),
    error: say("Erreur · Error"),
    pending: say("En attente · Pending"),
    unknown: say("Inconnu · Unknown"),
  };

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-slate-950">{say("Serveurs · Servers")}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {say("Dernier état de serveur enregistré pour chaque hébergement de cet espace. · Last recorded server status for each hosting service in this workspace.")}
        </p>
      </header>
      {hosting.source === "database" && hosting.hostingServices.length > 0 ? (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {hosting.hostingServices.map((service) => (
            <li key={service.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <Link href={`/dashboard/web-hosting/environments?env=${encodeURIComponent(service.id)}`} className="font-medium text-blue-700 hover:underline">
                  {service.primaryDomain || service.planName}
                </Link>
                {service.primaryDomain && <p className="text-sm text-slate-600">{service.planName}</p>}
              </div>
              <Badge tone={webToneForStatus(service.serverStatus)}>
                {statuses[service.serverStatus] ?? statuses.unknown}
              </Badge>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={Server}
          title={hosting.source === "database"
            ? say("Aucun hébergement · No hosting services")
            : say("État des serveurs indisponible · Server status unavailable")}
          description={hosting.source === "database"
            ? say("Les hébergements associés à cet espace apparaîtront ici. · Hosting services linked to this workspace will appear here.")
            : say("Réessayez dans quelques instants. · Try again in a moment.")}
        />
      )}
    </section>
  );
}
