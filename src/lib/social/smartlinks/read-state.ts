import type { SmartLinkView } from "./store";

export type SmartLinksBlockedState = "selection_required" | "brand_unresolved" | "not_activated" | "unavailable";
export type SmartLinksReadState =
  | { state: "ready"; links: SmartLinkView[] }
  | { state: SmartLinksBlockedState; links: [] };

export const SMARTLINK_WORKSPACE_HEADER = "x-takatak-smartlinks-workspace";
export const SMARTLINK_BRAND_HEADER = "x-takatak-smartlinks-brand";

export function smartLinkScopeMatches(
  headers: Pick<Headers, "get">,
  clientId: string,
  businessBrandId: string | null,
): boolean {
  return Boolean(businessBrandId &&
    headers.get(SMARTLINK_WORKSPACE_HEADER) === clientId &&
    headers.get(SMARTLINK_BRAND_HEADER) === businessBrandId);
}

/** No data reads for an unresolved brand. Only an explicit missing-table
 * result is not activated; all failed reads are unavailable. */
export async function loadSmartLinksReadState(
  activeBrandId: string | null,
  availableBrandIds: string[],
  isActivated: () => Promise<boolean>,
  list: (brandId: string) => Promise<SmartLinkView[]>,
): Promise<SmartLinksReadState> {
  if (!activeBrandId || !availableBrandIds.includes(activeBrandId)) {
    return { state: availableBrandIds.length ? "selection_required" : "brand_unresolved", links: [] };
  }
  try {
    if (!(await isActivated())) return { state: "not_activated", links: [] };
    return { state: "ready", links: await list(activeBrandId) };
  } catch {
    return { state: "unavailable", links: [] };
  }
}
