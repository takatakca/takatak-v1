"use client";

import { useDashboardLanguage } from "@/components/layout/dashboard-language";
import { inLanguage } from "@/lib/dashboard/in-language";

/**
 * A fixed "Français · English" text shown in the account's language only
 * (Account settings › Preferences). For literal texts only: never pass
 * client data (a name may contain " · ").
 */
export function AccountText({ text }: { text: string }) {
  return <>{inLanguage(text, useDashboardLanguage())}</>;
}
