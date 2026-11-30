import "server-only";

// The signed-in account's dashboard language for server components, read the
// same way as the dashboard layout (profile › Preferences). One read per
// request: React cache() dedupes it.
import { cache } from "react";

import { getServerAccessContext } from "@/lib/security/access-context";

import { inLanguage } from "./in-language";
import { getDashboardLanguage } from "./language";
import type { DashboardLanguage } from "./nav-fr";

export const getAccountLanguage = cache(async (): Promise<DashboardLanguage> => {
  const { profileDetails } = await getServerAccessContext();
  return getDashboardLanguage(profileDetails?.id ?? null);
});

/**
 * A picker for fixed "français · English" texts on a server page:
 * `const say = await accountSay();` then `say("Rapports · Reports")`.
 * Never for client data.
 */
export async function accountSay(): Promise<(text: string) => string> {
  const lang = await getAccountLanguage();
  return (text: string) => inLanguage(text, lang);
}
