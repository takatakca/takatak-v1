import { getHostingReadContext } from "@/lib/web-hosting/read-context";
import { HostingOverview } from "@/components/web-hosting/hosting-overview";
import { syncUpmindHostingForSession } from "@/lib/integrations/upmind/upmind-hosting-sync";
import {
  getDomainAssetsData,
  getHostingServicesData,
} from "@/lib/web-hosting/web-hosting-data";

export const dynamic = "force-dynamic";

export default async function HostingPackagesPage() {
  const context = await getHostingReadContext();
  await syncUpmindHostingForSession(context[0]);
  const [hosting, domains] = await Promise.all([
    getHostingServicesData(...context),
    getDomainAssetsData(...context),
  ]);

  const liveHosting = hosting.hostingServices.filter(
    (service) => service.fromUpmind,
  );
  const sourceLabel =
    hosting.source === "database"
      ? liveHosting.length
        ? "Upmind — hosting recorded from paid or provisioned events."
        : "No Upmind hosting yet. Demo placeholders are hidden until a real plan lands."
      : hosting.sourceLabel;

  return (
    <HostingOverview
      services={liveHosting}
      domains={domains.domains.filter(
        (domain) => domain.registrar !== "internal_demo",
      )}
      sourceLabel={sourceLabel}
    />
  );
}
