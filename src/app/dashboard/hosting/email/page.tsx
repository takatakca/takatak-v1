import Link from "next/link";
import { Mail } from "lucide-react";

import { EmptyState } from "@/components/saas/empty-state";
import { accountSay } from "@/lib/dashboard/account-language";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { getHostingServicesData } from "@/lib/web-hosting/web-hosting-data";
import { upmindClientPortalLoginUrl } from "@/lib/website/upmind-config";

export const dynamic = "force-dynamic";

export default async function HostingEmailPage() {
  const access = await requireWorkspacePermission("view_dashboard", "/dashboard/hosting/email");
  const [say, restriction] = await Promise.all([accountSay(), loadBrandRestriction(access)]);
  const hosting = await getHostingServicesData(access, restriction);
  const services = hosting.source === "database"
    ? hosting.hostingServices.filter((service) => service.fromUpmind && service.status === "active_internal")
    : [];

  return (
    <section className="space-y-5">
      <h1 className="text-xl font-semibold text-slate-950">{say("Comptes courriel · Email accounts")}</h1>
      {services.length ? (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <p className="max-w-2xl text-sm text-slate-600">
            {say("Dans le portail Upmind, ouvrez Produits et services, choisissez votre hébergement et ouvrez son panneau pour gérer les boîtes courriel. · In the Upmind portal, open Products & Services, choose your hosting service, then open its control panel to manage mailboxes.")}
          </p>
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
            {services.map((service) => (
              <li key={service.id} className="p-3">
                <p className="text-sm font-medium text-slate-900">{service.primaryDomain || service.planName}</p>
                {service.brandName && <p className="text-sm text-slate-600">{service.brandName}</p>}
              </li>
            ))}
          </ul>
          <a href={upmindClientPortalLoginUrl()} className="inline-flex rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-800">
            {say("Ouvrir le portail Upmind · Open the Upmind portal")}
          </a>
        </div>
      ) : (
        <EmptyState
          icon={Mail}
          title={hosting.source === "database" ? say("Aucun hébergement Upmind actif · No active Upmind hosting") : say("Hébergements temporairement indisponibles · Hosting services are temporarily unavailable")}
          description={<Link href="/dashboard/support" className="font-medium text-blue-700 hover:underline">{say("Contacter le soutien pour retrouver vos boîtes courriel · Contact support to locate your mailboxes")}</Link>}
        />
      )}
    </section>
  );
}
