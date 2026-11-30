import { WebsitesManager } from "@/components/web-hosting/websites-manager";
import { normalizeSiteDomain } from "@/lib/analytics/parse";
import { getPrisma } from "@/lib/db/prisma";
import { monitoringWorkspaceEntitled, snapshotState } from "@/lib/monitoring/policy";
import { getMonitoringDashboard } from "@/lib/monitoring/store";
import { getServerAccessContext } from "@/lib/security/access-context";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { businessBrandIdFilter, loadBrandRestriction } from "@/lib/security/member-brand-access";
import { getDomainAssetsData, getHostingServicesData } from "@/lib/web-hosting/web-hosting-data";

export const dynamic = "force-dynamic";

export default async function WebsitesPage() {
  const { access } = await getServerAccessContext();
  const restriction = access.mode === "client_scoped" ? await loadBrandRestriction(access) : null;
  const [domains, hosting, monitoring] = await Promise.all([
    getDomainAssetsData(access),
    getHostingServicesData(access),
    access.mode === "client_scoped" && hasEffectivePermission(access, "view_dashboard")
      ? getMonitoringDashboard(access.activeClientId, restriction)
      : null,
  ]);
  const liveDomains = domains.domains.filter((domain) => domain.registrar !== "internal_demo");
  const hosts = liveDomains.flatMap((domain) => normalizeSiteDomain(domain.domainName) ?? []);
  const prisma = getPrisma();
  const canViewTraffic = access.mode === "client_scoped" && hasEffectivePermission(access, "view_reports");
  const trafficByHost: Record<string, number> = {};
  let trafficUnavailable = false;
  let topPages: Array<{ label: string; count: number }> = [];
  let topSources: Array<{ label: string | null; count: number }> = [];

  if (prisma && canViewTraffic && hosts.length > 0) {
    const end = new Date();
    const start = new Date(end.getTime() - 30 * 86_400_000);
    const pageviews = {
      clientId: access.activeClientId,
      type: "pageview" as const,
      occurredAt: { gte: start, lte: end },
    };
    try {
      const sites = await prisma.analyticsSite.findMany({
        where: {
          clientId: access.activeClientId,
          ...businessBrandIdFilter(restriction),
          active: true,
          domain: { in: hosts },
        },
        select: {
          id: true,
          domain: true,
          _count: { select: { events: { where: pageviews } } },
        },
      });
      if (sites.length > 0) {
        const where = { ...pageviews, siteId: { in: sites.map((site) => site.id) } };
        const [pages, sources] = await Promise.all([
          prisma.analyticsEvent.groupBy({
            by: ["path"], where, _count: { id: true },
            orderBy: [{ _count: { id: "desc" } }, { path: "asc" }], take: 5,
          }),
          prisma.analyticsEvent.groupBy({
            by: ["referrerHost"], where, _count: { id: true },
            orderBy: [{ _count: { id: "desc" } }, { referrerHost: "asc" }], take: 5,
          }),
        ]);
        topPages = pages.map((row) => ({ label: row.path, count: row._count.id }));
        topSources = sources.map((row) => ({ label: row.referrerHost, count: row._count.id }));
      }
      for (const site of sites) {
        trafficByHost[site.domain] = (trafficByHost[site.domain] ?? 0) + site._count.events;
      }
    } catch {
      trafficUnavailable = true;
      console.error("[hosting-websites] Website traffic unavailable");
    }
  }

  const monitoringByDomain = access.mode === "client_scoped" && monitoring
    ? Object.fromEntries(monitoring.rows.map((row) => [
        row.id,
        monitoringWorkspaceEntitled(access.activeClientId, row.billing, monitoring.now)
          ? snapshotState(row.snapshot, monitoring.now)
          : "inactive" as const,
      ] as const))
    : {};

  return (
    <WebsitesManager
      domains={liveDomains}
      hosting={hosting.hostingServices}
      sourceLabel={domains.sourceLabel}
      trafficByHost={trafficByHost}
      trafficUnavailable={trafficUnavailable}
      topPages={topPages}
      topSources={topSources}
      monitoringByDomain={monitoringByDomain}
      monitoringUnavailable={monitoring?.unavailable ?? false}
    />
  );
}
