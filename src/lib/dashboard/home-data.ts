import { resolveDashboardRange, type DashboardHomeRange } from "./home-range";
export { resolveDashboardRange, type DashboardHomeRange } from "./home-range";
import { Prisma } from "@prisma/client";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";
import { getPrisma } from "@/lib/db/prisma";
import { clientWhere, resolveDataScope, socialAnalyticsWhere } from "@/lib/security/data-scope";
import type { TenantAccess } from "@/lib/security/tenant-access";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { getServerAccessContext } from "@/lib/security/access-context";

export type DashboardHomeSource = "database" | "mock" | "unavailable";

export type HonestConnectionStatus = "connected" | "not_connected" | "error" | "expired";

export interface DashboardKpiMetric {
  label: string;
  value: number | null;
  previous: number | null;
  series: number[];
  hint: string;
  available: boolean;
}

export interface DashboardIntegrationRow {
  key: "website" | "social" | "advertising" | "reviews";
  label: string;
  href: string;
  detail: string;
  platforms: string[];
  status: HonestConnectionStatus;
}

export interface PerformanceSlice {
  available?: boolean;
  key: string;
  label: string;
  value: number;
  color: string;
}

export interface TopPageRow {
  path: string;
  pageviews: number;
  changePct: number | null;
}

export interface TopSocialPostRow {
  id: string;
  platform: string;
  caption: string;
  engagement: number | null;
  live: boolean;
}

export interface RecentReviewRow {
  id: string;
  reviewerName: string;
  rating: number | null;
  body: string;
  provider: string;
  reviewedAt: string | null;
}

export interface DashboardHomeData {
  source: DashboardHomeSource;
  sourceLabel: string;
  range: DashboardHomeRange;
  welcomeName: string;
  kpis: {
    reach: DashboardKpiMetric;
    engagement: DashboardKpiMetric;
    websiteTraffic: DashboardKpiMetric;
    conversions: DashboardKpiMetric & { href?: string };
    avgRating: DashboardKpiMetric & { reviewCount: number };
  };
  integrations: DashboardIntegrationRow[];
  performance: PerformanceSlice[];
  topPages: TopPageRow[];
  topPosts: TopSocialPostRow[];
  reviews: RecentReviewRow[];
}

function isoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function previousRange(range: DashboardHomeRange): DashboardHomeRange {
  const from = new Date(`${range.from}T00:00:00.000Z`);
  const to = new Date(`${range.to}T00:00:00.000Z`);
  const days = Math.max(1, Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1);
  const prevTo = new Date(from);
  prevTo.setUTCDate(prevTo.getUTCDate() - 1);
  const prevFrom = new Date(prevTo);
  prevFrom.setUTCDate(prevFrom.getUTCDate() - (days - 1));
  return { from: isoDate(prevFrom), to: isoDate(prevTo) };
}

function dateWhere(range: DashboardHomeRange) {
  return {
    gte: new Date(`${range.from}T00:00:00.000Z`),
    lte: new Date(`${range.to}T23:59:59.999Z`),
  };
}

function emptyKpi(label: string, hint: string): DashboardKpiMetric {
  return { label, value: null, previous: null, series: [], hint, available: false };
}

function viewerName(options: {
  displayName: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  clientName: string | null;
}): string {
  const composed = [options.firstName, options.lastName].filter(Boolean).join(" ");
  // No name known: greet without one ("Welcome back"), never "there" or a raw email.
  return options.displayName || composed || options.clientName || "";
}

const EMPTY: Omit<DashboardHomeData, "source" | "sourceLabel" | "range" | "welcomeName"> = {
  kpis: {
    reach: emptyKpi("Total Reach", "Social reach is unavailable until analytics sync."),
    engagement: emptyKpi("Engagement", "Engagement is unavailable until analytics sync."),
    websiteTraffic: emptyKpi("Website Traffic", "Website analytics is not connected."),
    conversions: emptyKpi("Conversions", "No conversion records in this range."),
    avgRating: {
      ...emptyKpi("Avg. Rating", "No reviews yet."),
      reviewCount: 0,
    },
  },
  integrations: [
    {
      key: "website",
      label: "Website",
      href: "/dashboard/web-hosting",
      detail: "No website connected",
      platforms: [],
      status: "not_connected",
    },
    {
      key: "social",
      label: "Social Media",
      href: "/dashboard/social",
      detail: "No accounts connected",
      platforms: [],
      status: "not_connected",
    },
    {
      key: "advertising",
      label: "Advertising",
      href: "/dashboard/advertising",
      detail: "No ad accounts connected",
      platforms: [],
      status: "not_connected",
    },
    {
      key: "reviews",
      label: "Reviews",
      href: "/dashboard/growth/reviews",
      detail: "No review sources connected",
      platforms: [],
      status: "not_connected",
    },
  ],
  performance: [
    { key: "website", label: "Website", value: 0, color: "#3b82f6" },
    { key: "social", label: "Social Media", value: 0, color: "#29C3FF" },
    { key: "advertising", label: "Advertising", value: 0, color: "#8b5cf6" },
    { key: "reviews", label: "Reviews", value: 0, color: "#0B1B3D" },
  ],
  topPages: [],
  topPosts: [],
  reviews: [],
};

function connectionStatus(statuses: string[]): HonestConnectionStatus {
  if (statuses.includes("connected")) return "connected";
  if (statuses.includes("error")) return "error";
  if (statuses.includes("expired")) return "expired";
  return "not_connected";
}

function preview(text: string | null | undefined, max = 88): string {
  if (!text) return "Untitled post";
  const trimmed = text.replace(/\s+/g, " ").trim();
  return trimmed.length > max ? `${trimmed.slice(0, max - 1)}…` : trimmed;
}

export async function getDashboardHomeData(options: {
  from?: string;
  to?: string;
  access?: TenantAccess;
}): Promise<DashboardHomeData> {
  const range = resolveDashboardRange(options.from, options.to);
  const prev = previousRange(range);
  const context = options.access ? null : await getServerAccessContext();
  const access = options.access ?? context?.access;
  const scope = await resolveDataScope(access);
  const { displayEmail, profileDetails, activeClientName } = context ?? {};

  const welcomeName = viewerName({
    displayName: profileDetails?.displayName ?? null,
    firstName: profileDetails?.firstName ?? null,
    lastName: profileDetails?.lastName ?? null,
    email: profileDetails?.email ?? displayEmail ?? null,
    clientName: activeClientName ?? null,
  });

  if (scope.kind === "unavailable") {
    return {
      source: "unavailable",
      sourceLabel: scope.label,
      range,
      welcomeName,
      ...EMPTY,
    };
  }

  const prisma = scope.kind === "db" ? getPrisma() : null;
  if (!prisma || scope.kind !== "db") {
    return {
      source: "mock",
      sourceLabel: "Mock foundation data — database not connected yet.",
      range,
      welcomeName,
      ...EMPTY,
    };
  }

  const websiteTraffic = emptyKpi("Website Traffic", "Website analytics is not connected.");
  const topPages: TopPageRow[] = [];
  if (access?.mode === "client_scoped" && hasEffectivePermission(access, "view_reports")) {
    const currentPeriod = dateWhere(range);
    const previousPeriod = dateWhere(prev);
    const restriction = await loadBrandRestriction(access);
    const brandScope = restriction === null ? Prisma.empty : Prisma.sql`
      AND "siteId" IN (
        SELECT "id" FROM "analytics_sites"
        WHERE "clientId" = ${access.activeClientId}::uuid
          AND "businessBrandId" = ANY(${[...restriction]}::uuid[])
      )`;
    const pageviews = Prisma.sql`
      FROM analytics_events
      WHERE "clientId" = ${access.activeClientId}::uuid AND "type" = 'pageview'
        AND "occurredAt" BETWEEN ${previousPeriod.gte} AND ${currentPeriod.lte} ${brandScope}`;
    try {
      const [daily, pages] = await Promise.all([
        prisma.$queryRaw<Array<{ day: string; count: bigint }>>`
          SELECT to_char("occurredAt", 'YYYY-MM-DD') AS day, count(*) AS count
          ${pageviews}
          GROUP BY 1 ORDER BY 1`,
        prisma.$queryRaw<Array<{ path: string; current: bigint; previous: bigint }>>`
          SELECT "path",
                 count(*) FILTER (WHERE "occurredAt" >= ${currentPeriod.gte}) AS "current",
                 count(*) FILTER (WHERE "occurredAt" < ${currentPeriod.gte}) AS "previous"
          ${pageviews}
          GROUP BY "path"
          HAVING count(*) FILTER (WHERE "occurredAt" >= ${currentPeriod.gte}) > 0
          ORDER BY "current" DESC, "path" ASC LIMIT 5`,
      ]);
      const current = daily.filter((row) => row.day >= range.from);
      const previous = daily.filter((row) => row.day < range.from);
      if (current.length > 0) {
        const counts = current.map((row) => Number(row.count));
        websiteTraffic.value = counts.reduce((sum, count) => sum + count, 0);
        websiteTraffic.series = counts;
        websiteTraffic.available = true;
      }
      if (previous.length > 0) {
        websiteTraffic.previous = previous.reduce((sum, row) => sum + Number(row.count), 0);
      }
      topPages.push(...pages.map((row) => ({
        path: row.path,
        pageviews: Number(row.current),
        changePct: Number(row.previous) > 0 ? Math.round((Number(row.current) / Number(row.previous) - 1) * 100) : null,
      })));
    } catch {
      websiteTraffic.hint = "Website analytics is temporarily unavailable.";
      console.error("[dashboard-home] Website analytics unavailable");
    }
  }

  try {
    const where = clientWhere(scope);
    const socialWhere = socialAnalyticsWhere(scope);
    const listingWhere = {
      ...where,
      ...(scope.allowMockFallback ? {} : { provider: { not: "internal_demo" as const } }),
    };
    const reviewsWhere = {
      ...listingWhere,
      OR: [{ reviewedAt: dateWhere(range) }, { reviewedAt: null, createdAt: dateWhere(range) }],
    };
    const [
      currentSocial,
      previousSocial,
      dailySocial,
      domains,
      socialAccounts,
      adAccounts,
      adCurrent,
      adClicksPrevious,
      wonLeadsCurrent,
      wonLeadsPrevious,
      reviewsAgg,
      reviews,
      listings,
      contentItems,
      socialPosts,
    ] = await Promise.all([
      prisma.socialAnalyticsDaily.aggregate({
        where: { ...socialWhere, date: dateWhere(range) },
        _sum: { reach: true, engagement: true },
      }),
      prisma.socialAnalyticsDaily.aggregate({
        where: { ...socialWhere, date: dateWhere(prev) },
        _sum: { reach: true, engagement: true },
      }),
      prisma.socialAnalyticsDaily.findMany({
        where: { ...socialWhere, date: dateWhere(range) },
        orderBy: { date: "asc" },
        select: { date: true, reach: true, engagement: true },
      }),
      prisma.domainAsset.findMany({
        where: scope.allowMockFallback
          ? where
          : { ...where, OR: [{ registrar: null }, { registrar: { not: "internal_demo" } }] },
        orderBy: { createdAt: "asc" },
        take: 3,
        select: { domainName: true, status: true },
      }),
      prisma.socialAccount.findMany({
        where,
        select: { platform: true, status: true },
      }),
      prisma.socialAdAccount.findMany({
        where,
        select: { platform: true, status: true, displayName: true },
      }),
      prisma.socialAdAnalyticsDaily.aggregate({
        where: { ...socialWhere, date: dateWhere(range) },
        _sum: { clicks: true, impressions: true },
      }),
      prisma.socialAdAnalyticsDaily.aggregate({
        where: { ...socialWhere, date: dateWhere(prev) },
        _sum: { clicks: true },
      }),
      prisma.lead.count({
        where: { ...where, status: "won_internal", createdAt: dateWhere(range) },
      }),
      prisma.lead.count({
        where: { ...where, status: "won_internal", createdAt: dateWhere(prev) },
      }),
      prisma.listingReview.aggregate({
        where: { ...reviewsWhere, rating: { not: null } },
        _avg: { rating: true },
        _count: { _all: true },
      }),
      prisma.listingReview.findMany({
        where: reviewsWhere,
        orderBy: [{ reviewedAt: "desc" }, { createdAt: "desc" }],
        take: 4,
        select: {
          id: true,
          reviewerName: true,
          rating: true,
          body: true,
          title: true,
          provider: true,
          reviewedAt: true,
        },
      }),
      prisma.localListing.findMany({
        where: listingWhere,
        select: { provider: true, status: true, platformName: true },
      }),
      prisma.socialContentItem.findMany({
        where: {
          ...where,
          availability: "available",
          publishedAt: dateWhere(range),
        },
        orderBy: { engagement: "desc" },
        take: 5,
        select: {
          id: true,
          captionExcerpt: true,
          engagement: true,
          socialAccount: { select: { platform: true } },
        },
      }),
      prisma.socialPost.findMany({
        where: { ...where, status: "published", publishedAt: dateWhere(range) },
        orderBy: { publishedAt: "desc" },
        take: 5,
        select: { id: true, platform: true, caption: true, status: true },
      }),
    ]);

    // One point per day, even if the workspace has several social accounts.
    const dailyTotals = new Map<number, { reach: number; engagement: number }>();
    for (const row of dailySocial) {
      const day = row.date.getTime();
      const totals = dailyTotals.get(day) ?? { reach: 0, engagement: 0 };
      totals.reach += row.reach;
      totals.engagement += row.engagement;
      dailyTotals.set(day, totals);
    }
    const totals = Array.from(dailyTotals.values());
    const reachSeries = totals.map((row) => row.reach);
    const engagementSeries = totals.map((row) => row.engagement);
    const hasSocialAnalytics = dailySocial.length > 0;
    const reachValue = currentSocial._sum.reach ?? 0;
    const engagementValue = currentSocial._sum.engagement ?? 0;
    const adClicks = adCurrent._sum.clicks ?? 0;
    // Keep the existing click / won-lead priority, but name and compare like units.
    const showClicks = adClicks > 0 || (wonLeadsCurrent === 0 && adCurrent._sum.clicks != null);
    const conversionValue = showClicks ? adClicks : wonLeadsCurrent;
    const conversionPrevious = showClicks ? adClicksPrevious._sum.clicks : wonLeadsPrevious;
    const reviewCount = reviewsAgg._count._all;
    const avgRating = reviewsAgg._avg.rating;

    const connectedSocial = socialAccounts.filter((account) => account.status === "connected");
    const connectedAds = adAccounts.filter((account) => account.status === "connected");
    const liveReviewSources = listings.filter(
      (listing) => listing.provider === "google_business" || listing.provider === "qmaps",
    );

    const integrations: DashboardIntegrationRow[] = [
      {
        key: "website",
        label: "Website",
        href: "/dashboard/growth/analytics",
        detail: domains[0]?.domainName ? `https://${domains[0].domainName}` : "No website connected",
        platforms: [],
        status: websiteTraffic.available || websiteTraffic.previous !== null ? "connected" : "not_connected",
      },
      {
        key: "social",
        label: "Social Media",
        href: "/dashboard/social",
        detail:
          connectedSocial.length > 0
            ? `${connectedSocial.length} account${connectedSocial.length === 1 ? "" : "s"} linked`
            : "No accounts connected",
        platforms: [...new Set(connectedSocial.map((account) => account.platform))],
        status: connectionStatus(socialAccounts.map((account) => account.status)),
      },
      {
        key: "advertising",
        label: "Advertising",
        href: "/dashboard/advertising",
        detail:
          connectedAds.length > 0
            ? connectedAds.map((account) => account.displayName ?? account.platform).join(", ")
            : "No ad accounts connected",
        platforms: [...new Set(connectedAds.map((account) => account.platform))],
        status: connectionStatus(adAccounts.map((account) => account.status)),
      },
      {
        key: "reviews",
        label: "Reviews",
        href: "/dashboard/growth/reviews",
        detail:
          liveReviewSources.length > 0
            ? [...new Set(liveReviewSources.map((listing) => listing.platformName))].join(", ")
            : "No review sources connected",
        platforms: [...new Set(liveReviewSources.map((listing) => listing.provider))],
        status: liveReviewSources.length > 0 ? "connected" : "not_connected",
      },
    ];

    const topPosts: TopSocialPostRow[] =
      contentItems.length > 0
        ? contentItems.map((item) => ({
            id: item.id,
            platform: item.socialAccount.platform,
            caption: preview(item.captionExcerpt),
            engagement: item.engagement,
            live: true,
          }))
        : socialPosts.map((post) => ({
            id: post.id,
            platform: post.platform,
            caption: preview(post.caption),
            engagement: null,
            live: false,
          }));

    return {
      source: "database",
      sourceLabel: "Live workspace records for the selected date range.",
      range,
      welcomeName,
      kpis: {
        reach: {
          label: "Total Reach",
          value: hasSocialAnalytics ? reachValue : null,
          previous: hasSocialAnalytics ? previousSocial._sum.reach : null,
          series: reachSeries,
          hint: hasSocialAnalytics
            ? "Social reach from synced analytics."
            : "Social reach appears after analytics sync.",
          available: hasSocialAnalytics,
        },
        engagement: {
          label: "Engagement",
          value: hasSocialAnalytics ? engagementValue : null,
          previous: hasSocialAnalytics ? previousSocial._sum.engagement : null,
          series: engagementSeries,
          hint: hasSocialAnalytics
            ? "Reactions, comments, and shares from synced posts."
            : "Engagement appears after analytics sync.",
          available: hasSocialAnalytics,
        },
        websiteTraffic,
        conversions: {
          label: showClicks ? "Ad clicks" : "Won leads",
          href: showClicks ? "/dashboard/advertising" : "/dashboard/leads/inbox",
          value: conversionValue,
          previous: conversionPrevious,
          series: [],
          hint: showClicks ? "Ad clicks in this range." : "Won leads in this range.",
          available: true,
        },
        avgRating: {
          label: "Avg. Rating",
          value: avgRating,
          previous: null,
          series: [],
          hint: reviewCount ? `${reviewCount} review${reviewCount === 1 ? "" : "s"}` : "No reviews yet.",
          available: reviewCount > 0,
          reviewCount,
        },
      },
      integrations,
      performance: [
        { key: "website", label: "Website", available: websiteTraffic.available, value: websiteTraffic.value ?? 0, color: "#3b82f6" },
        {
          key: "social",
          label: "Social Media",
          available: hasSocialAnalytics,
          value: hasSocialAnalytics ? reachValue : 0,
          color: "#29C3FF",
        },
        {
          key: "advertising",
          label: "Advertising",
          available: adCurrent._sum.impressions != null,
          value: adCurrent._sum.impressions ?? 0,
          color: "#8b5cf6",
        },
        {
          key: "reviews",
          label: "Reviews",
          available: liveReviewSources.length > 0 || reviewCount > 0,
          value: reviewCount,
          color: "#0B1B3D",
        },
      ],
      topPages,
      topPosts,
      reviews: reviews.map((review) => ({
        id: review.id,
        reviewerName: review.reviewerName?.trim() || "Reviewer",
        rating: review.rating,
        body: review.body || review.title ? preview(review.body || review.title, 110) : "",
        provider: review.provider,
        reviewedAt: review.reviewedAt?.toISOString() ?? null,
      })),
    };
  } catch {
    console.error("[dashboard-home] Query failed");
    if (!scope.allowMockFallback) {
      return {
        source: "unavailable",
        sourceLabel: "Data is temporarily unavailable.",
        range,
        welcomeName,
        ...EMPTY,
      };
    }
    return {
      source: "mock",
      sourceLabel: "Mock foundation data — dashboard query failed.",
      range,
      welcomeName,
      ...EMPTY,
    };
  }
}
