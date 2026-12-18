"use client";

import { useWord } from "@/components/dashboard/use-word";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bell, CalendarRange, Menu } from "lucide-react";
import { useEffect, useMemo, useRef, useState, Suspense } from "react";
import { UserProfileMenu } from "@/components/layout/user-profile-menu";
import { LanguageSwitch } from "@/components/layout/language-switch";
import type { SessionSnapshot } from "@/lib/auth/session-snapshot";
import { pageSubtitleForPath, pageTitleForPath } from "@/lib/dashboard/dashboard-config";
import { navLabel } from "@/lib/dashboard/nav-fr";
import { useDashboardLocale } from "@/components/layout/dashboard-language";

function isoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function defaultRange(): { from: string; to: string } {
  const to = new Date();
  const from = new Date();
  from.setUTCDate(from.getUTCDate() - 30);
  return { from: isoDate(from), to: isoDate(to) };
}

function formatRangeLabel(from: string, to: string, locale: string): string {
  const fromDate = new Date(`${from}T00:00:00.000Z`);
  const toDate = new Date(`${to}T00:00:00.000Z`);
  if (
    Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime()) ||
    fromDate.toISOString().slice(0, 10) !== from ||
    toDate.toISOString().slice(0, 10) !== to || fromDate > toDate
  ) return "—";
  return new Intl.DateTimeFormat(locale, {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  }).formatRange(fromDate, toDate);
}

function DateRangePicker() {
  const w = useWord();
  const locale = useDashboardLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const fallback = useMemo(() => defaultRange(), []);
  const from = searchParams.get("from") ?? fallback.from;
  const to = searchParams.get("to") ?? fallback.to;
  const [open, setOpen] = useState(false);
  const [draftFrom, setDraftFrom] = useState(from);
  const [draftTo, setDraftTo] = useState(to);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftFrom(from);
    setDraftTo(to);
  }, [from, to]);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      dialogRef.current?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  function applyRange() {
    const params = new URLSearchParams(searchParams.toString());
    params.set("from", draftFrom);
    params.set("to", draftTo);
    router.push(`${pathname}?${params.toString()}`);
    setOpen(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
  }

  return (
    <div ref={panelRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls="dashboard-date-range-dialog"
        onClick={() => setOpen((current) => !current)}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
      >
        <CalendarRange className="h-4 w-4 text-slate-400" aria-hidden="true" />
        <span className="hidden sm:inline">{formatRangeLabel(from, to, locale)}</span>
        <span className="sm:hidden">{w("Dates")}</span>
      </button>
      {open ? (
        <div
          ref={dialogRef}
          id="dashboard-date-range-dialog"
          role="dialog"
          aria-labelledby="dashboard-date-range-title"
          className="absolute right-0 top-full z-40 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-xl"
        >
          <p id="dashboard-date-range-title" className="text-xs font-semibold uppercase tracking-wide text-slate-500">{w("Date range")}</p>
          <div className="mt-3 grid gap-3">
            <label className="block text-xs font-medium text-slate-600">
              {w("From")}
              <input
                type="date"
                value={draftFrom}
                max={draftTo}
                onChange={(event) => setDraftFrom(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600">
              {w("To")}
              <input
                type="date"
                value={draftTo}
                min={draftFrom}
                onChange={(event) => setDraftTo(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800"
              />
            </label>
          </div>
          <button
            type="button"
            onClick={applyRange}
            className="mt-3 w-full rounded-lg bg-[#1565D8] px-3 py-2 text-sm font-medium text-white"
          >
            {w("Apply")}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function DashboardTopbar({
  onOpenSidebar,
  session,
  unreadNotificationCount = 0,
}: {
  onOpenSidebar: () => void;
  session: SessionSnapshot;
  unreadNotificationCount?: number;
}) {
  const w = useWord();
  const pathname = usePathname();
  const language = useDashboardLocale();
  // The English subtitles have no French version yet: shown only in English.
  const subtitle = language === "en" ? pageSubtitleForPath(pathname) : null;
  const showDateRange =
    pathname === "/dashboard" ||
    pathname === "/dashboard/web-hosting" ||
    pathname.startsWith("/dashboard/web-hosting/websites") ||
    pathname.startsWith("/dashboard/web-hosting/domains") ||
    pathname.startsWith("/dashboard/web-hosting/ssl") ||
    pathname.startsWith("/dashboard/web-hosting/hosting") ||
    pathname === "/dashboard/hosting" ||
    pathname.startsWith("/dashboard/hosting/");
  const badgeCount = unreadNotificationCount > 99 ? "99+" : String(unreadNotificationCount);

  return (
    <header className="sticky top-0 z-20 flex min-h-[72px] items-center gap-3 border-b border-slate-200/80 bg-white px-4 py-3 sm:px-6">
      <button
        type="button"
        data-no-pending
        onClick={onOpenSidebar}
        aria-label={w("Open sidebar")}
        className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex min-w-0 items-start gap-2">
        <Menu className="mt-0.5 hidden h-5 w-5 shrink-0 text-slate-500 lg:block" aria-hidden="true" />
        <div className="min-w-0">
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            {navLabel(pageTitleForPath(pathname), language)}
          </h1>
          {subtitle ? <p className="truncate text-xs text-slate-500">{subtitle}</p> : null}
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        {showDateRange ? (
          <Suspense
            fallback={
              <div className="h-10 w-44 rounded-lg border border-slate-200 bg-white" />
            }
          >
            <DateRangePicker />
          </Suspense>
        ) : null}

        {session.configured ? <LanguageSwitch /> : null}

        <Link
          href="/dashboard/notifications"
          aria-label={
            unreadNotificationCount
              ? `${new Intl.NumberFormat(language).format(unreadNotificationCount)} ${language === "fr" ? "notifications non lues" : language === "es" ? "notificaciones sin leer" : "unread notifications"}`
              : language === "es" ? "Notificaciones" : w("Notifications")
          }
          className="relative rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <Bell className="h-5 w-5" />
          {unreadNotificationCount > 0 ? (
            <span className="absolute right-0.5 top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
              {badgeCount}
            </span>
          ) : null}
        </Link>

        <UserProfileMenu session={session} />

        {pathname === "/dashboard/hosting" || pathname.startsWith("/dashboard/hosting/") ? (
          <Link
            href="/hosting"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {language === "es" ? "+ Añadir alojamiento" : language === "fr" ? "+ Ajouter un hébergement" : "+ Add hosting"}
          </Link>
        ) : null}
      </div>
    </header>
  );
}
