import Link from "next/link";
import { Archive } from "lucide-react";

import { EmptyState } from "@/components/saas/empty-state";
import { accountSay } from "@/lib/dashboard/account-language";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { getHostingServicesData } from "@/lib/web-hosting/web-hosting-data";

export const dynamic = "force-dynamic";

export default async function HostingBackupsPage() {
  const access = await requireWorkspacePermission("view_dashboard", "/dashboard/web-hosting/backups");
  const [say, restriction] = await Promise.all([accountSay(), loadBrandRestriction(access)]);
  const hosting = await getHostingServicesData(access, restriction);
  const services = hosting.source === "database"
    ? hosting.hostingServices.filter((service) => service.status === "active_internal")
    : [];

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-xl font-semibold text-slate-950">{say("Sauvegardes et restauration · Backups and restoration")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          {say("Demandez à l’équipe de confirmer les sauvegardes disponibles ou de préparer une restauration pour votre site. · Ask the team to confirm available backups or prepare a restoration for your site.")}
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
              <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-blue-700">
                <Link href={`/dashboard/support?demande=hosting-backup&hosting=${encodeURIComponent(service.id)}`} className="hover:underline">
                  {say("Demander les sauvegardes · Ask about backups")}
                </Link>
                <Link href={`/dashboard/support?demande=hosting-restore&hosting=${encodeURIComponent(service.id)}`} className="hover:underline">
                  {say("Demander une restauration · Request a restoration")}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={Archive}
          title={hosting.source === "database" ? say("Aucun hébergement actif · No active hosting services") : say("Hébergements temporairement indisponibles · Hosting services are temporarily unavailable")}
          description={<Link href="/dashboard/support" className="font-medium text-blue-700 hover:underline">{say("Contacter le soutien pour retrouver votre hébergement · Contact support to locate your hosting service")}</Link>}
        />
      )}
    </section>
  );
}
