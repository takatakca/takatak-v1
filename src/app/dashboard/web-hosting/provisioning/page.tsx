import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { accountSay } from "@/lib/dashboard/account-language";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { webToneForStatus } from "@/lib/web-hosting/status";
import { getHostingServicesData } from "@/lib/web-hosting/web-hosting-data";

export const dynamic = "force-dynamic";

const statusLabels: Record<string, string> = {
  planned: "Planifié · Planned",
  pending_setup: "Mise en service en attente · Awaiting setup",
  active_internal: "Actif · Active",
  paused: "Suspendu · Suspended",
  failed: "Configuration échouée · Setup failed",
  cancelled: "Annulé · Cancelled",
};

export default async function ProvisioningPage() {
  const access = await requireWorkspacePermission("view_dashboard", "/dashboard/web-hosting/provisioning");
  const [say, restriction] = await Promise.all([accountSay(), loadBrandRestriction(access)]);
  const data = await getHostingServicesData(access, restriction);
  const services = data.hostingServices.filter((service) => service.fromUpmind);

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-950">{say("Mise en service · Hosting setup")}</h1>
        <Link href="/dashboard/web-hosting/hosting" className="text-sm font-medium text-blue-700 hover:underline">
          {say("Voir les forfaits d’hébergement · View hosting plans")}
        </Link>
      </header>
      {services.length ? (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {services.map((service) => (
            <li key={service.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-slate-900">{service.planName}</p>
                <p className="text-xs text-slate-600">
                  {service.primaryDomain ?? service.brandName ?? say("Domaine en attente · Domain pending")}
                </p>
              </div>
              <Badge tone={webToneForStatus(service.status)}>{say(statusLabels[service.status] ?? "État inconnu · Unknown status")}</Badge>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
          {data.source === "unavailable"
            ? say("Impossible de charger les hébergements pour le moment. · Hosting could not be loaded right now.")
            : say("Aucun hébergement Upmind n’est enregistré dans cet espace. · No Upmind hosting is recorded in this workspace.")}
        </p>
      )}
    </section>
  );
}
