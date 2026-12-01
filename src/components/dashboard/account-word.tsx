"use client";

import { useDashboardLanguage } from "@/components/layout/dashboard-language";
import { dashboardWord } from "@/lib/dashboard/words-fr";

/** A short dashboard label (status, type) in the account's language. */
export function AccountWord({ text }: { text: string }) {
  return <>{dashboardWord(text, useDashboardLanguage())}</>;
}
