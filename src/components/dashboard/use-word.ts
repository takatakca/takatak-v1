"use client";

import { useDashboardLanguage } from "@/components/layout/dashboard-language";
import { dashboardWord } from "@/lib/dashboard/words-fr";

/**
 * `const w = useWord();` then `w("Active")` or `w("Actif · Active")`: a fixed
 * text of a client component in the account's language. Never for client data.
 */
export function useWord(): (text: string) => string {
  const lang = useDashboardLanguage();
  return (text: string) => dashboardWord(text, lang);
}
