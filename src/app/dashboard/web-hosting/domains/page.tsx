import { getHostingReadContext } from "@/lib/web-hosting/read-context";
import { DomainsManager } from "@/components/web-hosting/domains-manager";
import { getDomainRenewalNotices } from "@/lib/web-hosting/domain-renewal-notices";
import { syncUpmindDomainsForSession } from "@/lib/integrations/upmind/upmind-domain-sync";
import {
  getDnsRecordsData,
  getDomainAssetsData,
  getHostingServicesData,
  getProvisioningTimelineData,
  getSslCertificatesData,
} from "@/lib/web-hosting/web-hosting-data";

export const dynamic = "force-dynamic";

export default async function DomainsPage() {
  const context = await getHostingReadContext();
  await syncUpmindDomainsForSession(context[0]);
  const [domains, hosting, dns, ssl, steps] = await Promise.all([
    getDomainAssetsData(...context),
    getHostingServicesData(...context),
    getDnsRecordsData(...context),
    getSslCertificatesData(...context),
    getProvisioningTimelineData(...context),
  ]);

  const liveDomains = domains.domains.filter(
    (domain) => domain.registrar !== "internal_demo",
  );
  const liveNames = new Set(liveDomains.map((domain) => domain.domainName));
  const activity = steps.steps.filter((step) =>
    ["domain_connected", "dns_checked", "ssl_requested", "ssl_ready"].includes(
      step.type,
    ),
  );
  const sourceLabel =
    domains.source === "database"
      ? liveDomains.length
        ? "Domaines enregistrés depuis Upmind · Domains recorded from Upmind"
        : "Aucun domaine Upmind n’est lié à cet espace · No Upmind domains linked to this workspace"
      : domains.sourceLabel;

  // A server-side opt-in: no notices from demo/fallback data or unverified imports.
  // This read-only card is not the website-wide renewal banner or notification job.
  const renewalNotices =
    process.env.TAKATAK_DOMAIN_RENEWAL_NOTICES_ENABLED === "true"
      ? getDomainRenewalNotices({ source: domains.source, domains: liveDomains })
      : [];

  return (
    <DomainsManager
      domains={liveDomains}
      renewalNotices={renewalNotices}
      hosting={hosting.hostingServices.filter(
        (row) => !row.primaryDomain || liveNames.has(row.primaryDomain),
      )}
      records={dns.records.filter((row) => liveNames.has(row.domainName))}
      certificates={ssl.certificates.filter((row) =>
        liveNames.has(row.domainName),
      )}
      activity={activity.length ? activity : []}
      sourceLabel={sourceLabel}
    />
  );
}
