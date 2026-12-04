import Link from "next/link";
import { Layers } from "lucide-react";

import { EmptyState } from "@/components/saas/empty-state";
import { accountSay } from "@/lib/dashboard/account-language";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { getHostingServicesData } from "@/lib/web-hosting/web-hosting-data";

export const dynamic = "force-dynamic";

export default async function HostingStagingPage() {
  const access = await requireWorkspacePermission("view_dashboard", "/dashboard/web-hosting/staging");
  const [say, restriction] = await Promise.all([accountSay(), loadBrandRestriction(access)]);
  const hosting = await getHostingServicesData(access, restriction);
  const services = hosting.source === "database"
    ? hosting.hostingServices.filter((service) => service.status === "active_internal")
    : [];

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-xl font-semibold text-slate-950">{say("Préproduction · Staging")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          {say("Choisissez un hébergement actif pour demander à l’équipe de préparer un environnement de préproduction isolé. · Choose an active hosting service to ask the team to prepare an isolated staging environment.")}
        </p>
      </header>
      {services.length ? (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {services.map((service) => (
            <li key={service.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-medium text-slate-900">{service.primaryDomain || service.planName}</p>
                {service.brandName && <p className="text-sm text-slate-600">{service.brandName}</p>}
              </div>
              <Link href={`/dashboard/support?demande=hosting-staging&hosting=${encodeURIComponent(service.id)}`} className="text-sm font-semibold text-blue-700 hover:underline">
                {say("Demander un environnement de préproduction · Request a staging environment")}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={Layers}
          title={hosting.source === "database" ? say("Aucun hébergement actif · No active hosting services") : say("Hébergements temporairement indisponibles · Hosting services are temporarily unavailable")}
          description={<Link href="/dashboard/support" className="font-medium text-blue-700 hover:underline">{say("Contacter le soutien pour retrouver votre hébergement · Contact support to locate your hosting service")}</Link>}
        />
      )}
    </section>
  );
}
