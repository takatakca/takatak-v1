export function formatCompactNumber(value: number | null | undefined, locale = "en-CA"): string {
  if (value == null) return "—";
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function formatChangePct(current: number | null, previous: number | null, locale = "en-CA"): {
  label: string;
  tone: "up" | "down" | "flat";
} | null {
  if (current == null || previous == null) return null;
  if (previous === 0 && current === 0) return { label: "0%", tone: "flat" };
  if (previous === 0) {
    const label = locale.startsWith("fr") ? "Nouveau" : locale.startsWith("es") ? "Nuevo" : "New";
    return { label, tone: "up" };
  }
  const pct = ((current - previous) / previous) * 100;
  if (pct > 0.05 || pct < -0.05) {
    const label = new Intl.NumberFormat(locale, {
      style: "percent",
      maximumFractionDigits: Math.abs(pct) >= 10 ? 0 : 1,
    }).format(Math.abs(pct) / 100);
    return { label, tone: pct > 0 ? "up" : "down" };
  }
  return { label: "0%", tone: "flat" };
} | null {
  if (current == null || previous == null) return null;
  if (previous === 0 && current === 0) return { label: "0%", tone: "flat" };
  if (previous === 0) return { label: "100%", tone: "up" };
  const pct = ((current - previous) / previous) * 100;
  const rounded = Math.abs(pct) >= 10 ? pct.toFixed(0) : pct.toFixed(1);
  if (pct > 0.05) return { label: `${rounded}%`, tone: "up" };
  if (pct < -0.05) return { label: `${Math.abs(Number(rounded))}%`, tone: "down" };
  return { label: "0%", tone: "flat" };
}

export function formatChangePoints(current: number | null, previous: number | null, locale = "en-CA"): {
  label: string;
  tone: "up" | "down" | "flat";
} | null {
  if (current == null || previous == null) return null;
  const delta = current - previous;
  if (Math.abs(delta) < 0.05) return { label: new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(0), tone: "flat" };
  return {
    label: new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(delta)),
    tone: delta > 0 ? "up" : "down",
  };
} | null {
  if (current == null || previous == null) return null;
  const delta = current - previous;
  if (Math.abs(delta) < 0.05) return { label: "0.0", tone: "flat" };
  return {
    label: Math.abs(delta).toFixed(1),
    tone: delta > 0 ? "up" : "down",
  };
}

export function formatRelativeTime(
  iso: string | null,
  locale = "en-CA",
  now = new Date(),
): string {
  if (!iso) return "";
  const date = new Date(iso);
  const then = date.getTime();
  if (Number.isNaN(then)) return "";
  const elapsed = now.getTime() - then;
  const absolute = Math.abs(elapsed);
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  if (absolute < 60_000) return relative.format(0, "second");
  if (absolute < 3_600_000) return relative.format(Math.round(-elapsed / 60_000), "minute");
  if (absolute < 86_400_000) return relative.format(Math.round(-elapsed / 3_600_000), "hour");
  if (absolute < 14 * 86_400_000) return relative.format(Math.round(-elapsed / 86_400_000), "day");
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(date);
}

export function platformLabel(platform: string): string {
  const labels: Record<string, string> = {
    facebook: "Facebook",
    instagram: "Instagram",
    linkedin: "LinkedIn",
    tiktok: "TikTok",
    youtube: "YouTube",
    google_business: "Google",
    google_ads: "Google Ads",
    looker_studio: "Looker Studio",
    meta_ads: "Meta Ads",
    x: "X",
    web: "Web",
    blog: "Blog",
    threads: "Threads",
    pinterest: "Pinterest",
    internal_demo: "Internal",
    qmaps: "QMAPS",
  };
  return labels[platform] ?? platform.replaceAll("_", " ");
}

export const PLATFORM_COLORS: Record<string, string> = {
  facebook: "#1877F2",
  instagram: "#E1306C",
  linkedin: "#0A66C2",
  tiktok: "#111111",
  youtube: "#FF0000",
  google_business: "#4285F4",
  google_ads: "#4285F4",
  looker_studio: "#6C63FF",
  meta_ads: "#0668E1",
  x: "#111111",
  threads: "#111111",
};
