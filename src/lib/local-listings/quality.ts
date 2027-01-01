// #613 — Local listings data quality. Pure functions: no network, no database,
// no provider call. A link is checked for its shape only, never opened.

export type CategoryKey =
  | "restaurant"
  | "cafe_bakery"
  | "food_retail"
  | "business_services"
  | "home_services"
  | "health_beauty"
  | "automotive_transport"
  | "lodging_travel"
  | "retail"
  | "other";

export const CATEGORY_LABELS: Record<CategoryKey, string> = {
  restaurant: "Restaurant · Restaurant",
  cafe_bakery: "Café et boulangerie · Café and bakery",
  food_retail: "Alimentation · Food retail",
  business_services: "Services aux entreprises · Business services",
  home_services: "Services à domicile · Home services",
  health_beauty: "Santé et beauté · Health and beauty",
  automotive_transport: "Auto et transport · Automotive and transport",
  lodging_travel: "Hébergement et voyage · Lodging and travel",
  retail: "Commerce de détail · Retail",
  other: "Autre · Other",
};

// Order matters: the first matching rule wins.
const CATEGORY_RULES: Array<[CategoryKey, RegExp]> = [
  ["cafe_bakery", /\b(cafe|coffee|bakery|boulangerie|patisserie|pastry)\b/],
  ["restaurant", /\b(restaurant|resto|pizza|pizzeria|bistro|diner|grill|sushi|traiteur|catering|fast.?food)\b/],
  ["food_retail", /\b(grocery|epicerie|boucherie|butcher|market|marche|depanneur|food)\b/],
  ["automotive_transport", /\b(auto|automotive|car|garage|taxi|transport|towing|remorquage)\b/],
  ["health_beauty", /\b(health|sante|spa|salon|beauty|beaute|clinic|clinique|dental|dentiste)\b/],
  ["home_services", /\b(plumb\w*|plombier|plomberie|electric\w*|cleaning|menage|renovation|construction|roofing|toiture|debris)\b/],
  ["lodging_travel", /\b(hotel|resort|lodging|hebergement|travel|voyage)\b/],
  ["business_services", /\b(business|service|services|agency|agence|consult\w*|marketing|account\w*|comptab\w*|legal|avocat)\b/],
  ["retail", /\b(store|shop|boutique|magasin|retail)\b/],
];

const plain = (value: string) =>
  value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Free-form category → controlled key. Null means no category at all. */
export function categoryKey(category: string | null | undefined): CategoryKey | null {
  const text = plain(category ?? "").trim();
  if (!text) return null;
  return CATEGORY_RULES.find(([, rule]) => rule.test(text))?.[0] ?? "other";
}

export type ListingField =
  | "category"
  | "address"
  | "city"
  | "region"
  | "postalCode"
  | "phone"
  | "website";

export const FIELD_LABELS: Record<ListingField, string> = {
  category: "catégorie · category",
  address: "adresse · address",
  city: "ville · city",
  region: "province · region",
  postalCode: "code postal · postal code",
  phone: "téléphone · phone",
  website: "site web · website",
};

const FIELDS = Object.keys(FIELD_LABELS) as ListingField[];

export function listingCompleteness(
  values: Partial<Record<ListingField, string | null | undefined>>,
): { percent: number; missing: ListingField[] } {
  const missing = FIELDS.filter((field) => !values[field]?.trim());
  return {
    percent: Math.round(((FIELDS.length - missing.length) / FIELDS.length) * 100),
    missing,
  };
}

export type Freshness = "fresh" | "aging" | "stale" | "never";

export const FRESHNESS_LABELS: Record<Freshness, string> = {
  fresh: "À jour · Up to date",
  aging: "À revoir bientôt · Due soon",
  stale: "Périmée · Out of date",
  never: "Jamais vérifiée · Never checked",
};

/** Up to 30 days: fresh. Up to 90: aging. Older: stale. */
export function freshness(lastCheckedAt: Date | string | null | undefined, now: Date = new Date()): Freshness {
  if (!lastCheckedAt) return "never";
  const time = new Date(lastCheckedAt).getTime();
  if (Number.isNaN(time)) return "never";
  const days = (now.getTime() - time) / 86_400_000;
  // A date in the future cannot be a real check (one day of time-zone slack).
  if (days < -1) return "stale";
  if (days <= 30) return "fresh";
  return days <= 90 ? "aging" : "stale";
}

export const freshnessTone = (value: Freshness) =>
  value === "fresh" ? "success" : value === "aging" ? "warning" : "muted";

export type LinkState = "ok" | "insecure" | "invalid" | "missing";

export const LINK_LABELS: Record<Exclude<LinkState, "ok">, string> = {
  insecure: "Lien non sécurisé (http) · Insecure link (http)",
  invalid: "Lien invalide · Invalid link",
  missing: "Aucun lien · No link",
};

export function linkState(url: string | null | undefined): LinkState {
  const text = url?.trim();
  if (!text) return "missing";
  try {
    const parsed = new URL(text);
    // A link carrying a user name or password is refused and never shown.
    if (parsed.username || parsed.password) return "invalid";
    if (parsed.protocol === "https:") return "ok";
    return parsed.protocol === "http:" ? "insecure" : "invalid";
  } catch {
    return "invalid";
  }
}

const sameKey = (value: string | null | undefined) =>
  plain(value ?? "").replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Ids of listings sharing a name and a city on the same platform. A matching
 * name does not prove a duplicate (#613): this only asks a person to look.
 * Nothing is merged or deleted.
 */
export function sameNameListingIds(
  listings: Array<{ id: string; name: string; city: string | null; provider: string }>,
): Set<string> {
  const groups = new Map<string, string[]>();
  for (const l of listings) {
    const key = JSON.stringify([sameKey(l.name), sameKey(l.city), l.provider]);
    groups.set(key, [...(groups.get(key) ?? []), l.id]);
  }
  return new Set([...groups.values()].filter((ids) => ids.length > 1).flat());
}

/** Higher means fix first. Zero means nothing to do. Archived rows are left out. */
export function citationPriority(
  citation: { url: string | null; status: string; napStatus: string; lastCheckedAt: string | null },
  now: Date = new Date(),
): number {
  if (citation.status === "archived") return 0;
  const link = linkState(citation.url);
  const age = freshness(citation.lastCheckedAt, now);
  return (
    (["missing", "needs_update", "error"].includes(citation.status) ? 8 : 0) +
    (["inconsistent", "missing", "needs_review"].includes(citation.napStatus) ? 4 : 0) +
    (link === "invalid" || link === "insecure" ? 2 : 0) +
    (age === "stale" || age === "never" ? 1 : 0)
  );
}

export type ListingFilter = "incomplete" | "to_check" | "no_category";

export const LISTING_FILTER_LABELS: Record<ListingFilter, string> = {
  incomplete: "Incomplètes · Incomplete",
  to_check: "À vérifier · To check",
  no_category: "Sans catégorie · No category",
};

/** Reads the address-bar value. Anything unknown means "all listings". */
export function readListingFilter(value: unknown): ListingFilter | null {
  return typeof value === "string" && Object.hasOwn(LISTING_FILTER_LABELS, value) ? (value as ListingFilter) : null;
}

export function matchesListingFilter(
  listing: { completeness: number; categoryKey: string | null; lastCheckedAt: string | null },
  filter: ListingFilter | null,
  now: Date = new Date(),
): boolean {
  if (filter === "incomplete") return listing.completeness < 100;
  if (filter === "no_category") return !listing.categoryKey;
  if (filter === "to_check") return ["stale", "never"].includes(freshness(listing.lastCheckedAt, now));
  return true;
}
