import type { DashboardLocale } from "./ui-language";

export interface DashboardHomeRange {
  from: string;
  to: string;
}

function parseDay(value: string | undefined, fallback: Date): Date {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return fallback;
  return parsed;
}

// UI and server queries must resolve the same dates for bookmarked filters.
export function resolveDashboardRange(fromParam?: string, toParam?: string): DashboardHomeRange {
  const to = parseDay(toParam, new Date());
  const defaultFrom = new Date(to);
  defaultFrom.setUTCDate(defaultFrom.getUTCDate() - 30);
  const from = parseDay(fromParam, defaultFrom);
  return {
    from: (from <= to ? from : defaultFrom).toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

export function formatRangeLabel(range: DashboardHomeRange, language: DashboardLocale) {
  const date = new Intl.DateTimeFormat(language, {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });
  const from = new Date(`${range.from}T00:00:00.000Z`);
  const to = new Date(`${range.to}T00:00:00.000Z`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) ||
      from.toISOString().slice(0, 10) !== range.from || to.toISOString().slice(0, 10) !== range.to || from > to) return "—";
  return date.formatRange(from, to);
}
