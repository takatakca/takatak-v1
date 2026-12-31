import { quoteCsv } from "./citation-audit";
import { freshness, sameNameListingIds } from "./quality";
import type { LocalListingSummary } from "./types";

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
