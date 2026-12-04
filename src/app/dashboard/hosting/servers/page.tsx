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
  const services = hosting.source === "database"
    ? hosting.hostingServices.filter((service) => service.fromUpmind || service.status === "active_internal")
    : [];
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
          {say("Dernier état de serveur enregistré pour les hébergements raccordés à cet espace. · Last recorded server status for connected hosting services in this workspace.")}
        </p>
      </header>
      {services.length > 0 ? (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {services.map((service) => (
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
            ? say("Aucun hébergement raccordé · No connected hosting services")
            : say("État des serveurs indisponible · Server status unavailable")}
          description={hosting.source === "database"
            ? say("Les hébergements apparaîtront ici après leur mise en service. · Hosting services will appear here once connected.")
            : say("Réessayez dans quelques instants. · Try again in a moment.")}
        />
      )}
    </section>
  );
}
