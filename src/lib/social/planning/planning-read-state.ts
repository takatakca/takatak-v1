import type { PlanningBlockedData, PlanningBlockedState } from "./planning-types";

// The shared brand resolver may return an empty list on a query failure.
// Never present that ambiguous state as a verified absence of brands or posts.
export function planningReadState(
  hasDatabase: boolean,
  activeBrandId: string | null,
  availableBrandIds: string[],
): "ready" | PlanningBlockedState {
  if (!hasDatabase) return "unavailable";
  if (activeBrandId && availableBrandIds.includes(activeBrandId)) return "ready";
  return availableBrandIds.length ? "selection_required" : "brand_unresolved";
}

export function blockedPlanning(state: PlanningBlockedState): PlanningBlockedData {
  return {
    state,
    posts: [],
    connectedPlatforms: [],
    postsUsedThisMonth: null,
    monthlyPostAllowance: null,
    bestTimes: null,
  };
}
