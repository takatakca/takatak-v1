// Account preferences and translated dashboard surfaces support all three locales.
export const dashboardLocales = ["fr", "en", "es"] as const;
export type DashboardLocale = (typeof dashboardLocales)[number];

export function isDashboardLocale(value: unknown): value is DashboardLocale {
  return value === "fr" || value === "en" || value === "es";
}

export function browserDashboardLocale(header: string | null, fallback: DashboardLocale = "en"): DashboardLocale {
  let best = fallback;
  let weight = 0;
  for (const entry of (header ?? "").split(",")) {
    const [tag, parameter] = entry.trim().toLowerCase().split(/\s*;\s*/);
    const locale = tag.split("-")[0];
    const q = parameter === undefined ? 1 : Number(parameter.replace(/^q=/, ""));
    if (isDashboardLocale(locale) && q <= 1 && q > weight) {
      best = locale;
      weight = q;
    }
  }
  return best;
}
