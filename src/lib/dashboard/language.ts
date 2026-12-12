import "server-only";

import { cache } from "react";
import { cookies, headers } from "next/headers";
import { LANGUAGE_COOKIE } from "@/lib/website/home-seo";
import { getPrisma } from "@/lib/db/prisma";
import { asDashboardLanguage } from "./nav-fr";
import { browserDashboardLocale, isDashboardLocale, type DashboardLocale } from "./ui-language";

export const getDashboardLocale = cache(async (profileId: string | null | undefined): Promise<DashboardLocale> => {
  const db = getPrisma();
  if (profileId && db) {
    const profile = await db.profile.findUnique({ where: { id: profileId }, select: { language: true } }).catch(() => null);
    if (isDashboardLocale(profile?.language)) return profile.language;
  }
  return requestDashboardLocale("en");
});

export async function requestDashboardLocale(fallback: DashboardLocale): Promise<DashboardLocale> {
  const saved = (await cookies()).get(LANGUAGE_COOKIE)?.value;
  if (isDashboardLocale(saved)) return saved;
  return browserDashboardLocale((await headers()).get("accept-language"), fallback);
}

export async function getDashboardLanguage(profileId: string | null | undefined) {
  return asDashboardLanguage(await getDashboardLocale(profileId));
}
