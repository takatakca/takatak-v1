import { redirect } from "next/navigation";
import { DashboardSupportView } from "@/components/dashboard/support/dashboard-support-view";
import { getServerAccessContext } from "@/lib/security/access-context";
import { accountSay } from "@/lib/dashboard/account-language";
import { DASHBOARD_SUPPORT_PATH, readDashboardSupportRequest } from "@/lib/dashboard/support-request";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";
import { getHostingServicesData } from "@/lib/web-hosting/web-hosting-data";

export async function generateMetadata() {
  const say = await accountSay();
  return { title: say("Soutien · Support") };
}

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ demande?: string | string[]; hosting?: string | string[] }>;
}) {
  const [{ access, displayEmail }, { demande, hosting }] = await Promise.all([
    getServerAccessContext(),
    searchParams,
  ]);
  const request = readDashboardSupportRequest(demande, hosting);
  if (access.mode === "denied" && access.reason === "not_authenticated") {
    redirect(`/login?next=${encodeURIComponent(request?.returnPath ?? DASHBOARD_SUPPORT_PATH)}`);
  }
  let defaultMessage: string | undefined;
  if (request) {
    const say = await accountSay();
    defaultMessage = say(request.message);
    if (request.hostingId && access.mode === "client_scoped") {
      const services = await getHostingServicesData(access, await loadBrandRestriction(access));
      const service = services.source === "database"
        ? services.hostingServices.find((row) => row.id === request.hostingId && row.status === "active_internal")
        : undefined;
      if (service) defaultMessage += `\n\n${say("Hébergement · Hosting")} — ${service.primaryDomain || service.planName} (${service.id})`;
    }
  }
  return <DashboardSupportView email={displayEmail} defaultMessage={defaultMessage} />;
}
