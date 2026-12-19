"use client";

import { setDashboardLanguageAction } from "@/app/dashboard/language-actions";
import { useDashboardLocale } from "./dashboard-language";
import { dashboardLocales } from "@/lib/dashboard/ui-language";

const names = { fr: "Français", en: "English", es: "Español" };

export function LanguageSwitch() {
  const locale = useDashboardLocale();
  return (
    <form action={setDashboardLanguageAction} className="inline-flex shrink-0 rounded-md border border-slate-200">
      {dashboardLocales.map(choice => (
        <button key={choice} type="submit" name="language" value={choice}
          lang={choice} aria-label={names[choice]} title={names[choice]} aria-pressed={choice === locale}
          className="min-h-8 px-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 aria-pressed:bg-slate-100">
          {choice.toUpperCase()}
        </button>
      ))}
    </form>
  );
}
