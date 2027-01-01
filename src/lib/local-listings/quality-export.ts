import { quoteCsv } from "./citation-audit";
import { citationPriority, freshness, linkState, sameNameListingIds } from "./quality";
import type { ListingCitationSummary, LocalListingSummary } from "./types";

/** One row per listing, with what needs a person's attention. */
export function exportListingQualityCsv(listings: LocalListingSummary[]): string {
  const sameName = sameNameListingIds(listings);
  const rows = listings.map((l) => [
    l.name,
    l.city ?? "",
    l.platformName,
    String(l.completeness),
    l.missingFields.join(" "),
    freshness(l.lastCheckedAt),
    l.lastCheckedAt ?? "",
    l.categoryKey ?? "",
    sameName.has(l.id) ? "yes" : "no",
  ]);
  const header = ["name", "city", "platform", "completeness_percent", "missing_fields", "freshness", "last_checked", "category", "same_name_to_review"];
  return [header, ...rows].map((row) => row.map(quoteCsv).join(",")).join("\r\n");
}

/** Only the stored citations that need work, most urgent first. */
export function exportCitationFixesCsv(citations: ListingCitationSummary[]): string {
  const rows = citations
    .map((c) => ({ c, priority: citationPriority(c) }))
    .filter((item) => item.priority > 0)
    .sort((a, b) => b.priority - a.priority)
    .map(({ c }) => {
      const link = linkState(c.url);
      return [
        c.directoryName,
        c.listingName ?? "",
        link === "invalid" ? "" : (c.url ?? ""),
        link,
        c.status,
        c.napStatus,
        freshness(c.lastCheckedAt),
        c.lastCheckedAt ?? "",
      ];
    });
  const header = ["directory", "listing", "url", "link_check", "status", "nap_status", "freshness", "last_checked"];
  return [header, ...rows].map((row) => row.map(quoteCsv).join(",")).join("\r\n");
}
