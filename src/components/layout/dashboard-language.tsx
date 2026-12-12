"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";

import type { DashboardLocale } from "@/lib/dashboard/ui-language";
import { asDashboardLanguage, type DashboardLanguage } from "@/lib/dashboard/nav-fr";

const DashboardLanguageContext = createContext<DashboardLocale>("en");

/** The account's dashboard language (Account settings › Preferences). */
export function DashboardLanguageProvider({ language, children }: { language: DashboardLocale; children: ReactNode }) {
  // The page's lang attribute follows the account (the site's is French by
  // default); screen readers and components that read it use the right one.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  return <DashboardLanguageContext.Provider value={language}>{children}</DashboardLanguageContext.Provider>;
}

export function useDashboardLanguage(): DashboardLanguage {
  return asDashboardLanguage(useDashboardLocale());
}

export function useDashboardLocale(): DashboardLocale {
  return useContext(DashboardLanguageContext);
}
