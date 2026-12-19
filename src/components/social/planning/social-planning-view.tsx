"use client";

import { useWord } from "@/components/dashboard/use-word";
import { useDashboardLanguage } from "@/components/layout/dashboard-language";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Gem,
  Image as ImageIcon,
  MoreVertical,
  Plus,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  SocialPlatformIcon,
  type SocialPlatformKey,
} from "@/components/social/navigation/social-platform-icon";
import { withSocialPreview } from "@/components/social/preview/social-preview-query";
import { PublicationActions } from "@/components/social/publication-actions";
import { SOCIAL_BILLING_HREF } from "@/lib/billing/social/billing-banner-policy";
import { PUBLICATION_STATE_LABELS } from "@/lib/social/publishing/publication-model";
import { POST_STATUS_LABELS } from "@/lib/social/status";
import {
  groupPlanningPosts,
  planningPublicationEvidence,
  type PlanningPageData,
  type PlanningReadyData,
  type PlanningPost,
} from "@/lib/social/planning/planning-types";

const POST_STATUS_LABELS_FR: Record<string, string> = {
  draft: "Brouillon",
  pending_approval: "À approuver",
  approved: "Approuvée",
  scheduled: "Planifiée",
  published: "Publiée",
  failed: "Échec",
  blocked_by_plan: "Bloquée par le forfait",
};

function postStatusLabel(post: PlanningPost, fr: boolean): string {
  const evidence = planningPublicationEvidence(post);
  if (evidence === "verified") return fr ? "Publiée (vérifiée)" : "Published (verified)";
  if (evidence === "unverified") return fr ? "Publication à vérifier" : "Publication needs verification";
  return (fr ? POST_STATUS_LABELS_FR[post.status] : POST_STATUS_LABELS[post.status]) ?? post.status;
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const ROW_H = 60;
const TIME_COL = 72;

// Every tab works on real data or a real module: autolists are the Social
// Autopilot agent's weekly posts, flows are the running AI agents, and the
// rejected tab lists the posts refused at approval.
const TABS = [
  { id: "calendar", label: "Calendar", labelFr: "Calendrier", premium: false },
  { id: "list", label: "Scheduled & published", labelFr: "Planifiées et publiées", premium: false },
  { id: "library", label: "Posts library", labelFr: "Bibliothèque", premium: true },
  { id: "autolists", label: "Autolists", labelFr: "Listes automatiques", premium: false },
  { id: "deleted", label: "Rejected posts", labelFr: "Publications refusées", premium: false },
  { id: "flows", label: "Flows", labelFr: "Flux", premium: true },
] as const;

const MEDIA_LIBRARY_HREF = "/dashboard/ai-studio/saved";
const AGENTS_HREF = "/dashboard/growth/ai-engine";
const VIEWS_STORAGE_KEY = "takatak.planning.views";

type SavedView = { name: string; platform: string; query: string };

function readSavedViews(): SavedView[] {
  try {
    const raw = window.localStorage.getItem(VIEWS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((v): v is SavedView => typeof v?.name === "string" && typeof v?.platform === "string" && typeof v?.query === "string").slice(0, 20)
      : [];
  } catch {
    return [];
  }
}

function writeSavedViews(views: SavedView[]) {
  try {
    window.localStorage.setItem(VIEWS_STORAGE_KEY, JSON.stringify(views.slice(0, 20)));
  } catch {
    // Storage blocked: the view still applies for this visit.
  }
}

/** White to lavender by score (0–1): the brand's own best posting hours. */
function heatFromScore(score: number): string {
  const t = Math.min(1, Math.max(0, score));
  const mix = (from: number, to: number) => Math.round(from + (to - from) * t);
  return `rgb(${mix(255, 196)}, ${mix(255, 204)}, ${mix(255, 250)})`;
}

/** Where a new post is written today: the AI Studio content generator, then Saved › send to a social account. */
const CREATE_POST_HREF = "/dashboard/ai-studio/content-generator";

type TabId = (typeof TABS)[number]["id"];

const PLATFORM_KEYS: SocialPlatformKey[] = [
  "facebook",
  "instagram",
  "threads",
  "x",
  "linkedin",
  "pinterest",
  "tiktok",
  "youtube",
  "google_business",
];

function asPlatform(value: string): SocialPlatformKey | null {
  return PLATFORM_KEYS.includes(value as SocialPlatformKey)
    ? (value as SocialPlatformKey)
    : null;
}

function startOfWeekSunday(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  next.setDate(next.getDate() - next.getDay());
  return next;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatHour(hour: number, fr = false): string {
  if (fr) return `${String(hour).padStart(2, "0")} h`;
  if (hour === 0) {
    return "12:00am";
  }
  if (hour < 12) {
    return `${hour}:00am`;
  }
  if (hour === 12) {
    return "12:00pm";
  }
  return `${hour - 12}:00pm`;
}

function formatRange(start: Date, end: Date, fr = false): string {
  const opts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  };
  const locale = fr ? "fr-CA" : "en-US";
  return `${start.toLocaleDateString(locale, opts)} - ${end.toLocaleDateString(locale, opts)}`;
}

function formatClock(now: Date, timeZone: string, fr = false): string {
  const time = now.toLocaleTimeString(fr ? "fr-CA" : "en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  });
  return `${time} - ${timeZone}`;
}

function zonedHourMinute(
  date: Date,
  timeZone: string,
): { hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  return {
    hour: Number(parts.find((part) => part.type === "hour")?.value ?? 0),
    minute: Number(parts.find((part) => part.type === "minute")?.value ?? 0),
  };
}

function PremiumMark() {
  return (
    <span className="inline-flex h-3 w-3 items-center justify-center rounded-full bg-[#dfff32] text-[#1d1d1f]">
      <Gem className="h-[7px] w-[7px]" />
    </span>
  );
}

export function SocialPlanningView({
  data,
  canCreate,
  canPublish = false,
}: {
  data: PlanningPageData;
  canCreate: boolean;
  canPublish?: boolean;
}) {
  const fr = useDashboardLanguage() === "fr";
  const router = useRouter();
  if (data.state !== "ready") {
    const title = data.state === "selection_required"
      ? fr ? "Sélectionnez une marque" : "Select a brand"
      : fr ? "Planification indisponible" : "Planning unavailable";
    const description = data.state === "selection_required"
      ? fr ? "Choisissez une marque autorisée dans le sélecteur pour afficher son calendrier." : "Choose an authorized brand in the selector to view its calendar."
      : data.state === "brand_unresolved"
        ? fr ? "Aucune marque accessible n’a pu être déterminée. Vérifiez votre sélection ou réessayez." : "No accessible brand could be resolved. Check your selection or try again."
        : fr ? "Les données de planification ne peuvent pas être chargées. Réessayez plus tard." : "Planning data could not be loaded. Try again later.";
    return (
      <section className="m-6 rounded-xl border border-slate-200 bg-white p-6" role="status">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
        <button type="button" onClick={() => router.refresh()} className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">
          {fr ? "Actualiser" : "Refresh"}
        </button>
      </section>
    );
  }
  return <ReadySocialPlanningView data={data} canCreate={canCreate} canPublish={canPublish} />;
}

function ReadySocialPlanningView({
  data,
  canCreate,
  canPublish,
}: {
  data: PlanningReadyData;
  canCreate: boolean;
  canPublish: boolean;
}) {
  const fr = useDashboardLanguage() === "fr";
  const router = useRouter();
  const searchParams = useSearchParams();
  const billingHref = withSocialPreview(SOCIAL_BILLING_HREF, searchParams);
  const gridRef = useRef<HTMLDivElement>(null);

  const [tab, setTab] = useState<TabId>("calendar");
  const [query, setQuery] = useState("");
  const [weekStart, setWeekStart] = useState(() =>
    startOfWeekSunday(new Date()),
  );
  const [platformFilter, setPlatformFilter] = useState("any");
  const [filterOpen, setFilterOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [viewsOpen, setViewsOpen] = useState(false);
  const [savedViews, setSavedViews] = useState<SavedView[]>([]);
  const [bestTimes, setBestTimes] = useState(Boolean(data.bestTimes));
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setSavedViews(readSavedViews());
  }, []);
  const [now, setNow] = useState(() => new Date());
  const [timeZone, setTimeZone] = useState("UTC");

  useEffect(() => {
    setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const node = gridRef.current;
    if (!node) {
      return;
    }
    node.scrollTop = 0;
  }, []);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)),
    [weekStart],
  );
  const weekEnd = weekDays[6] ?? weekStart;
  const today = new Date();
  const isThisWeek = sameDay(weekStart, startOfWeekSunday(today));

  const connected = data.connectedPlatforms.map((platform) =>
    platform.toLowerCase(),
  );

  const visiblePosts = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return data.posts.filter((post) => {
      if (
        platformFilter !== "any" &&
        post.platform.toLowerCase() !== platformFilter
      ) {
        return false;
      }
      if (needle && !post.caption.toLowerCase().includes(needle)) {
        return false;
      }
      return true;
    });
  }, [data.posts, platformFilter, query]);

  const scheduled = visiblePosts.filter((post) => post.scheduledAt);
  const library = visiblePosts.filter(
    (post) =>
      !post.scheduledAt &&
      (post.status === "draft" ||
        post.status === "approved" ||
        post.status === "pending_approval"),
  );

  function postsInCell(day: Date, hour: number): PlanningPost[] {
    return scheduled.filter((post) => {
      if (!post.scheduledAt) {
        return false;
      }
      const at = new Date(post.scheduledAt);
      return sameDay(at, day) && at.getHours() === hour;
    });
  }

  function saveCurrentView() {
    const suggested = platformFilter !== "any" ? platformFilter.replaceAll("_", " ") : fr ? "Tous les réseaux" : "All networks";
    const name = window.prompt(fr ? "Nom de la vue" : "View name", query ? `${suggested} · ${query}` : suggested)?.trim();
    if (!name) return;
    const next = [{ name: name.slice(0, 60), platform: platformFilter, query }, ...savedViews.filter((view) => view.name !== name)];
    setSavedViews(next);
    writeSavedViews(next);
    setViewsOpen(false);
  }

  function exportWeekCsv() {
    const start = weekDays[0];
    const end = addDays(weekStart, 7);
    const rows = visiblePosts.filter((post) => {
      if (!post.scheduledAt) return false;
      const at = new Date(post.scheduledAt);
      return at >= start && at < end;
    });
    const escape = (value: string) => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);
    const header = fr ? ["Réseau", "Date", "État", "Texte"] : ["Network", "Date", "Status", "Caption"];
    const lines = [header.join(",")].concat(
      rows.map((post) => [post.platform, post.scheduledAt ?? "", postStatusLabel(post, fr), post.caption ?? ""].map((v) => escape(String(v))).join(",")),
    );
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `takatak-planification-${start.toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function openCreate() {
    if (!canCreate) {
      setNotice(fr ? "Vous n’avez pas la permission de créer des publications dans cet espace." : "You need permission to create posts in this workspace.");
      return;
    }
    router.push(CREATE_POST_HREF);
  }

  const showLimitBanner = data.monthlyPostAllowance !== null;
  const zonedNow = zonedHourMinute(now, timeZone);
  const nowTop = (zonedNow.hour + zonedNow.minute / 60) * ROW_H;

  const box =
    "inline-flex h-11 items-center rounded-lg border border-[#e3e6ea] bg-white text-[14.5px] text-[#1d1d1f] hover:bg-[#fafbfc]";
  const iconBox =
    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e3e6ea] bg-white text-[#667085] hover:bg-[#fafbfc]";

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#eaeeef] px-[50px] py-[30px]">
      <div className="shrink-0 border-b border-[#e4e7ec] bg-[#eaeeef]">
        <div className="flex items-center justify-between gap-6">
          <nav className="-mb-px flex flex-wrap gap-8" aria-label={fr ? "Planification" : "Planning"}>
            {TABS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 border-b-2 py-3 text-[16px] ${
                    active
                      ? "border-[#1d1d1f] font-medium text-[#1d1d1f]"
                      : "border-transparent text-[#6b7280] hover:text-[#1d1d1f]"
                  }`}
                >
                  {fr ? item.labelFr : item.label}
                  {item.premium ? <PremiumMark /> : null}
                </button>
              );
            })}
          </nav>
          <p className="hidden items-center gap-1 text-[12px] text-[#6b7280] sm:inline-flex">
            <Clock className="h-3.5 w-3.5" />
            {formatClock(now, timeZone, fr)}
            <ChevronDown className="h-3 w-3" />
          </p>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden  pt-8 pb-6">
        {showLimitBanner ? (
          <aside className="relative mb-8 shrink-0 overflow-hidden rounded-xl border border-[#e8eaed] bg-white">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-6 top-1/2 h-[160px] w-[160px] -translate-y-1/2"
              style={{
                backgroundImage: [
                  "radial-gradient(circle, transparent 26px, rgba(223,255,50,0.55) 27px, transparent 28px)",
                  "radial-gradient(circle, transparent 40px, rgba(223,255,50,0.38) 41px, transparent 42px)",
                  "radial-gradient(circle, transparent 54px, rgba(223,255,50,0.24) 55px, transparent 56px)",
                  "radial-gradient(circle, transparent 68px, rgba(223,255,50,0.14) 69px, transparent 70px)",
                ].join(", "),
              }}
            />
            <div className="relative z-10 flex flex-col gap-4 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:pr-6">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#dfff32] text-[#1d1d1f]">
                  <Gem className="h-3.5 w-3.5" />
                </span>
                <div className="flex flex-col gap-2">
                  <p className="text-[18px] font-semibold leading-5 text-[#1d1d1f]">
                    {fr ? "Besoin d’un forfait supérieur ?" : "Do you need a higher plan?"}
                  </p>
                  <p className="text-[15px] leading-5 text-[#6b7280]">
                    {fr ? "Vous avez publié " : "You have posted "}
                    <span className="font-semibold text-[#1d1d1f]">
                      {data.postsUsedThisMonth} {fr ? "sur" : "out of your"} {data.monthlyPostAllowance}
                    </span>{" "}
                    {fr
                      ? "publications permises par votre forfait ce mois-ci. Passez à un forfait supérieur pour augmenter la limite."
                      : "available posts in your plan this month. Upgrade your plan to increase the limit."}
                  </p>
                </div>
              </div>
              <Link
                href={billingHref}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-md bg-[#2a1728] px-3 text-[13px] font-semibold text-[#dfff32]"
              >
                {fr ? "Changer de forfait" : "Upgrade your plan"}
              </Link>
            </div>
          </aside>
        ) : null}

        {tab === "calendar" ? (
          <>
            <div 
              className="mb-6 flex w-full flex-nowrap items-center gap-2.5">
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">{fr ? "Chercher des publications" : "Search posts"}</span>
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={fr ? "Chercher" : "Search"}
                  className="h-11 w-full rounded-lg border border-[#e3e6ea] bg-white py-0 pl-8 pr-2.5 text-[14.5px] outline-none placeholder:text-slate-400 focus:border-[#4b8bf5]"
                />
              </label>

              <button
                type="button"
                onClick={() => setWeekStart(startOfWeekSunday(new Date()))}
                className={`${box} p-5 ${
                  isThisWeek ? "font-medium" : "text-slate-600"
                }`}
              >
                {fr ? "Cette semaine" : "This week"}
              </button>

              <div className="flex h-11 items-center overflow-hidden rounded-lg border border-[#e3e6ea] bg-white gap-5">
                <button
                  type="button"
                  aria-label={fr ? "Semaine précédente" : "Previous week"}
                  onClick={() => setWeekStart((current) => addDays(current, -7))}
                  className="flex h-11 w-10 border-r-1 items-center justify-center text-slate-500 hover:bg-[#fafbfc] hover:text-[#1d1d1f]"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <p className="inline-flex h-11 items-center justify-center gap-1 px-2 text-[14.5px] text-[#1d1d1f]">
                  <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                  {formatRange(weekStart, weekEnd, fr)}
                  <ChevronDown className="h-3 w-3 text-slate-400" />
                </p>
                <button
                  type="button"
                  aria-label={fr ? "Semaine suivante" : "Next week"}
                  onClick={() => setWeekStart((current) => addDays(current, 7))}
                  className="flex h-11 w-10 border-l-1 items-center justify-center text-slate-500 hover:bg-[#fafbfc] hover:text-[#1d1d1f]"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </div>

              <div className="relative flex items-center">
                <button
                  type="button"
                  aria-label={fr ? "Filtrer par réseau" : "Filter by network"}
                  onClick={() => setFilterOpen((open) => !open)}
                  className={`${iconBox} py-5 ${
                    platformFilter !== "any" ? "border-slate-300" : ""
                  }`}
                >
                  <Filter className="h-3.5 w-3.5" />
                </button>
                {filterOpen ? (
                  <div className="absolute left-0 top-9 z-20 w-44 rounded-lg bg-white py-1 shadow-[0_8px_28px_rgba(15,23,42,0.16)]">
                    <button
                      type="button"
                      onClick={() => {
                        setPlatformFilter("any");
                        setFilterOpen(false);
                      }}
                      className="block w-full px-3 py-1.5 text-left text-[13px] hover:bg-slate-50"
                    >
                      {fr ? "Tous les réseaux" : "Any network"}
                    </button>
                    {connected.map((platform) => (
                      <button
                        key={platform}
                        type="button"
                        onClick={() => {
                          setPlatformFilter(platform);
                          setFilterOpen(false);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] capitalize hover:bg-slate-50"
                      >
                        {asPlatform(platform) ? (
                          <SocialPlatformIcon
                            platform={asPlatform(platform)!}
                            className="h-3.5 w-3.5"
                          />
                        ) : null}
                        {platform.replaceAll("_", " ")}
                      </button>
                    ))}
                  </div>
                ) : null}

                <button
                  type="button"
                  aria-label={fr ? "Plus d’actions" : "More"}
                  aria-expanded={moreOpen}
                  onClick={() => setMoreOpen((open) => !open)}
                  className={`${iconBox} ml-1 h-11`}
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </button>
                {moreOpen ? (
                  <div className="absolute right-0 top-12 z-20 w-60 rounded-lg bg-white py-1 shadow-[0_8px_28px_rgba(15,23,42,0.16)]">
                    <button
                      type="button"
                      onClick={() => {
                        setPlatformFilter("any");
                        setQuery("");
                        setMoreOpen(false);
                      }}
                      className="block w-full px-3 py-2 text-left text-[13px] hover:bg-slate-50"
                    >
                      {fr ? "Réinitialiser les filtres" : "Reset filters"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        exportWeekCsv();
                        setMoreOpen(false);
                      }}
                      className="block w-full px-3 py-2 text-left text-[13px] hover:bg-slate-50"
                    >
                      {fr ? "Exporter la semaine (CSV)" : "Export this week (CSV)"}
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  aria-pressed={bestTimes}
                  onClick={() => {
                    if (!data.bestTimes) {
                      setNotice(
                        fr
                          ? "Les meilleures heures se calculent sur l’engagement réel de vos publications mesurées. Il en faut au moins 5 sur les 180 derniers jours ; elles s’afficheront dès qu’elles seront synchronisées."
                          : "Best times are computed from the real engagement of your measured posts. At least 5 are needed over the last 180 days; they appear as soon as they are synced.",
                      );
                      return;
                    }
                    setBestTimes((on) => !on);
                  }}
                  title={
                    data.bestTimes
                      ? fr
                        ? `Calculé sur ${data.bestTimes.sample} publications mesurées`
                        : `From ${data.bestTimes.sample} measured posts`
                      : undefined
                  }
                  className={`${box} gap-2 px-5 justify-center ${bestTimes && data.bestTimes ? "border-[#566DF1] text-[#20242A]" : ""}`}
                >
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {fr ? "Meilleures heures" : "Best times"}
                </button>

                <button
                  type="button"
                  aria-label={fr ? "Médiathèque" : "Media library"}
                  title={fr ? "Médiathèque (brouillons et médias du Studio IA)" : "Media library (AI Studio drafts and media)"}
                  onClick={() => router.push(MEDIA_LIBRARY_HREF)}
                  className={`${iconBox} h-11 w-11`}
                >
                  <ImageIcon className="h-5 w-5" />
                </button>

                <div className="relative">
                  <button
                    type="button"
                    aria-expanded={viewsOpen}
                    onClick={() => setViewsOpen((open) => !open)}
                    className={`${box} gap-1 px-5`}
                  >
                    {fr ? "Créer une vue" : "Create view"}
                    <ChevronDown className="h-3 w-3 text-slate-400" />
                  </button>
                  {viewsOpen ? (
                    <div className="absolute right-0 top-12 z-20 w-64 rounded-lg bg-white py-1 shadow-[0_8px_28px_rgba(15,23,42,0.16)]">
                      <button
                        type="button"
                        onClick={saveCurrentView}
                        className="block w-full px-3 py-2 text-left text-[13px] font-semibold hover:bg-slate-50"
                      >
                        {fr ? "Enregistrer les filtres actuels" : "Save the current filters"}
                      </button>
                      {savedViews.length === 0 ? (
                        <p className="px-3 py-2 text-[12px] text-slate-400">
                          {fr ? "Aucune vue enregistrée" : "No saved view yet"}
                        </p>
                      ) : (
                        savedViews.map((view) => (
                          <div key={view.name} className="flex items-center gap-2 px-3 py-1.5 text-[13px] hover:bg-slate-50">
                            <button
                              type="button"
                              className="min-w-0 flex-1 truncate text-left"
                              onClick={() => {
                                setPlatformFilter(view.platform);
                                setQuery(view.query);
                                setViewsOpen(false);
                              }}
                            >
                              {view.name}
                            </button>
                            <button
                              type="button"
                              aria-label={fr ? `Supprimer la vue ${view.name}` : `Delete view ${view.name}`}
                              onClick={() => {
                                const next = savedViews.filter((item) => item.name !== view.name);
                                setSavedViews(next);
                                writeSavedViews(next);
                              }}
                              className="text-slate-400 hover:text-rose-600"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={openCreate}
                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#2a1728] px-7 text-[13px] font-semibold text-[#dfff32] hover:bg-[#3b2438]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {fr ? "Créer une publication" : "Create post"}
                </button>
              </div>
            </div>

            <div className="mt-5 flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-xl">
              <div
                className="z-10 grid shrink-0 bg-[#eaeeef]"
                style={{
                  gridTemplateColumns: `${TIME_COL}px repeat(7, minmax(0, 1fr))`,
                }}
              >
                <div />
                {weekDays.map((day, dayIndex) => {
                  const isToday = sameDay(day, today);
                  const weekend = dayIndex === 0 || dayIndex === 6;
                  return (
                    <div
                      key={day.toISOString()}
                      className={`mx-px flex h-9 items-center justify-center px-2 gap-1 text-center text-[12px] text-[#4b5563] ${
                        isToday
                          ? "rounded-t-lg bg-[#d8dde2] font-medium text-[#1d1d1f]"
                          : weekend
                            ? "rounded-t-lg bg-[#e5e7eb]"
                            : "rounded-t-lg bg-[#f3f4f6]"
                      }`}
                    >
                      <span className="font-medium text-[#1d1d1f]">
                        {day.getDate()}
                      </span>{" "}
                      {day.toLocaleDateString(fr ? "fr-CA" : "en-US", { weekday: "long" })}
                    </div>
                  );
                })}
              </div>

              <div
                ref={gridRef}
                className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-white"
              >
                <div className="relative min-w-0">
                  {HOURS.map((hour) => (
                    <div
                      key={hour}
                      data-hour={hour}
                      className="relative grid box-border"
                      style={{
                        gridTemplateColumns: `${TIME_COL}px repeat(7, minmax(0, 1fr))`,
                        height: `${ROW_H}px`,
                      }}
                    >
                      <div
                        className="box-border border-b border-r border-[#e4e8ee] pr-2 text-right text-[11px] text-[#7d8794]"
                        style={{
                          height: `${ROW_H}px`,
                          lineHeight: `${ROW_H}px`,
                        }}
                      >
                        {formatHour(hour, fr)}
                      </div>
                      {weekDays.map((day, dayIndex) => {
                        const cellPosts = postsInCell(day, hour);
                        const fill =
                          bestTimes && data.bestTimes
                            ? heatFromScore(data.bestTimes.scores[dayIndex]?.[hour] ?? 0)
                            : "#ffffff";
                        return (
                          <div
                            key={`${day.toISOString()}-${hour}`}
                            className="relative box-border border-r border-[#e4e8ee] last:border-r-0"
                          >
                            <div
                              className="absolute inset-x-0 inset-y-px"
                              style={{ backgroundColor: fill }}
                            />
                            <div className="relative z-[1] p-0.5">
                              {cellPosts.map((post) => (
                                <CalendarPostChip key={post.id} post={post} />
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}

                  {isThisWeek ? (
                    <div
                      className="pointer-events-none absolute z-[3]"
                      style={{
                        top: nowTop,
                        left: TIME_COL,
                        right: 0,
                      }}
                    >
                      <div className="relative h-px bg-[#374151]">
                        <span className="absolute right-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#ff6b9d]" />
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
        </>
      ) : tab === "list" ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ScheduledPublishedPanel
            posts={visiblePosts}
            now={now}
            canPublish={canPublish}
          />
        </div>
      ) : tab === "library" ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <PlanningList
            posts={library}
            empty={fr ? "Aucun brouillon ni publication non planifiée pour l’instant." : "No drafts or unscheduled posts in the library yet."}
          />
        </div>
      ) : tab === "deleted" ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <PlanningList
            posts={visiblePosts.filter((post) => post.approvalStatus === "rejected")}
            empty={fr ? "Aucune publication refusée." : "No rejected posts."}
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <AutomationPanel kind={tab === "autolists" ? "autolists" : "flows"} />
        </div>
      )}
      </div>

      {notice ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/35 p-4">
          <button
            type="button"
            aria-label={fr ? "Fermer" : "Close"}
            className="absolute inset-0 cursor-default"
            onClick={() => setNotice(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.28)]">
            <button
              type="button"
              aria-label={fr ? "Fermer" : "Close"}
              onClick={() => setNotice(null)}
              className="absolute right-3 top-3 rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="pr-8 text-sm leading-6 text-slate-700">{notice}</p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="inline-flex h-9 items-center justify-center rounded-md bg-[#2a1728] px-4 text-sm font-semibold text-white"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function chipMarker(post: PlanningPost, fr: boolean): { symbol: string; className: string; title: string } | null {
  const state = post.publication?.state ?? null;
  const evidence = planningPublicationEvidence(post);
  if (evidence === "verified") {
    return { symbol: "✓", className: "text-emerald-600", title: fr ? "Publiée (vérifiée)" : "Published (verified)" };
  }
  if (evidence === "unverified") {
    return { symbol: "?", className: "text-amber-600", title: fr ? "Publication à vérifier" : "Publication needs verification" };
  }
  if (post.status === "failed" || state === "failed" || state === "needs_reconnect") {
    return { symbol: "!", className: "text-rose-600", title: fr ? "Échec de la publication" : "Publication failed" };
  }
  if (state === "uncertain" || state === "sending") {
    return { symbol: "…", className: "text-amber-600", title: fr ? "Publication en cours ou en attente de vérification" : "Publishing / awaiting verification" };
  }
  return null;
}

function CalendarPostChip({ post }: { post: PlanningPost }) {
  const fr = useDashboardLanguage() === "fr";
  const platform = asPlatform(post.platform);
  const marker = chipMarker(post, fr);
  return (
    <div className="group/post relative mb-0.5">
      <div className="flex cursor-default items-center gap-1 rounded-md bg-white/90 px-1.5 py-1 shadow-sm">
        {platform ? (
          <SocialPlatformIcon platform={platform} className="h-3 w-3" />
        ) : null}
        <span className="truncate text-[11px] text-[#1d1d1f]">
          {post.caption || (fr ? "Publication sans titre" : "Untitled post")}
        </span>
        {marker ? (
          <span className={`ml-auto shrink-0 text-[11px] font-bold ${marker.className}`} title={marker.title} aria-label={marker.title}>
            {marker.symbol}
          </span>
        ) : null}
      </div>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-[calc(100%+6px)] left-0 z-20 hidden max-w-[240px] rounded-lg bg-white px-3 py-2 text-left text-[12px] leading-5 text-[#1d1d1f] shadow-[0_8px_24px_rgba(15,23,42,0.16)] group-hover/post:block"
      >
        {post.caption || (fr ? "Publication sans titre" : "Untitled post")}
      </span>
    </div>
  );
}

function PlanningList({
  posts,
  empty,
}: {
  posts: PlanningPost[];
  empty: string;
}) {
  const fr = useDashboardLanguage() === "fr";
  if (posts.length === 0) {
    return <EmptyPanel text={empty} />;
  }

  return (
    <ul className="divide-y divide-slate-100 overflow-y-auto bg-white px-1 py-1">
      {posts.map((post) => {
        const platform = asPlatform(post.platform);
        return (
          <li key={post.id} className="flex items-center gap-3 py-3">
            {platform ? (
              <SocialPlatformIcon platform={platform} className="h-4 w-4" />
            ) : (
              <span className="w-4" />
            )}
            <p className="min-w-0 flex-1 truncate text-sm text-[#1d1d1f]">
              {post.caption || (fr ? "Publication sans titre" : "Untitled post")}
            </p>
            <span className="shrink-0 text-xs text-slate-400">
              {postStatusLabel(post, fr)}
            </span>
            <span className="shrink-0 text-xs text-slate-400">
              {post.scheduledAt
                ? new Date(post.scheduledAt).toLocaleString(fr ? "fr-CA" : "en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })
                : fr ? "Non planifiée" : "Unscheduled"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function formatWhen(value: string | null, fr = false): string {
  if (!value) return fr ? "Non planifiée" : "Unscheduled";
  return new Date(value).toLocaleString(fr ? "fr-CA" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function ScheduledPublishedPanel({
  posts,
  now,
  canPublish,
}: {
  posts: PlanningPost[];
  now: Date;
  canPublish: boolean;
}) {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  const groups = groupPlanningPosts(posts, now);
  const total = groups.upcoming.length + groups.attention.length + groups.published.length + groups.unverified.length + groups.inProgress.length;
  if (total === 0) {
    return (
      <EmptyPanel
        text={
          fr
            ? "Aucune publication planifiée ou publiée pour l’instant. Approuvez une publication, puis choisissez Publier maintenant ou Planifier."
            : "No scheduled or published posts yet. Approve a post, then choose Publish now or Schedule."
        }
      />
    );
  }
  const sections: Array<{ key: string; title: string; hint: string; posts: PlanningPost[] }> = [
    {
      key: "attention",
      title: fr ? "À corriger" : "Needs attention",
      hint: fr ? "En échec, en attente d’une reconnexion ou d’une vérification." : "Failed, waiting for a reconnection, or awaiting verification.",
      posts: groups.attention,
    },
    {
      key: "inProgress",
      title: fr ? "Publication en cours" : "Publishing",
      hint: fr ? "L’heure prévue est passée ; l’envoi ou la vérification est en cours." : "Scheduled time reached; the worker is delivering or verifying.",
      posts: groups.inProgress,
    },
    { key: "upcoming", title: fr ? "À venir" : "Upcoming", hint: fr ? "Publications planifiées, les plus proches d’abord." : "Scheduled posts, earliest first.", posts: groups.upcoming },
    { key: "unverified", title: fr ? "À vérifier" : "Needs verification", hint: fr ? "Statut historique ou incohérent : reçu incomplet. Ne republiez pas sans vérification." : "Historical or inconsistent status: incomplete receipt. Do not republish without verification.", posts: groups.unverified },
    { key: "published", title: fr ? "Publiées (vérifiées)" : "Published (verified)", hint: fr ? "Reçu enregistré avec identifiant et date de confirmation du réseau." : "Recorded receipt with provider post ID and confirmation time.", posts: groups.published },
  ];
  return (
    <div className="space-y-6 bg-white px-1 py-3">
      {sections
        .filter((section) => section.posts.length > 0)
        .map((section) => (
          <section key={section.key} aria-label={w(section.title)}>
            <h3 className="px-2 text-sm font-semibold text-[#1d1d1f]">
              {w(section.title)}
              <span className="ml-2 text-xs font-normal text-slate-400">{section.posts.length}</span>
            </h3>
            <p className="px-2 text-xs text-slate-400">{w(section.hint)}</p>
            <ul className="mt-2 divide-y divide-slate-100">
              {section.posts.map((post) => {
                const platform = asPlatform(post.platform);
                const state = post.publication?.state ?? null;
                const evidence = planningPublicationEvidence(post);
                return (
                  <li key={post.id} className="px-2 py-3">
                    <div className="flex items-start gap-3">
                      {platform ? (
                        <SocialPlatformIcon platform={platform} className="mt-0.5 h-4 w-4 shrink-0" />
                      ) : (
                        <span className="w-4 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-[#1d1d1f]">{post.caption || (fr ? "Publication sans titre" : "Untitled post")}</p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {postStatusLabel(post, fr)}
                          {" · "}
                          {evidence === "verified"
                            ? `${fr ? "Confirmée le" : "Confirmed"} ${formatWhen(post.publication?.confirmedAt ?? null, fr)}`
                            : formatWhen(post.scheduledAt, fr)}
                          {state && state !== "confirmed" ? ` · ${PUBLICATION_STATE_LABELS[state][fr ? "fr" : "en"]}` : ""}
                          {post.publication?.errorMessage ? ` — ${post.publication.errorMessage}` : ""}
                        </p>
                        {evidence === "verified" && post.publication?.permalinkUrl ? (
                          <a
                            href={post.publication.permalinkUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-block text-xs font-medium text-[#0a1f44] underline"
                          >
                            {fr ? "Ouvrir sur" : "Open on"} {platform ?? post.platform}
                          </a>
                        ) : null}
                        {canPublish && evidence === "none" && section.key !== "published" ? (
                          <PublicationActions
                            postId={post.id}
                            postStatus={post.status}
                            platform={post.platform}
                            approvalStatus={post.approvalStatus}
                            publication={post.publication}
                            canReview={false}
                            canPublish
                          />
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
    </div>
  );
}

/** Autolists and flows run on the real AI agents (Growth › AI Engine & Credits). */
function AutomationPanel({ kind }: { kind: "autolists" | "flows" }) {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  const items =
    kind === "autolists"
      ? [
          {
            title: fr ? "Social Autopilot" : "Social Autopilot",
            text: fr
              ? "Écrit les publications de la semaine (une par jour, adaptée à chaque réseau) chaque jour ou chaque semaine à l’heure choisie, puis les garde pour votre approbation."
              : "Writes the week's posts (one a day, adapted to each network) daily or weekly at the time you choose, then keeps them for your approval.",
          },
        ]
      : [
          {
            title: fr ? "Publication → approbation → envoi" : "Post → approval → send",
            text: fr
              ? "Chaque brouillon attend votre approbation, puis part tout de suite ou à l’heure planifiée, avec reçu du réseau."
              : "Every draft waits for your approval, then goes out now or at the scheduled time, with the network's receipt.",
          },
          {
            title: w("Chat Concierge"),
            text: fr ? "Répond aux messages du clavardage du site et crée les prospects." : "Answers website chat messages and creates leads.",
          },
          {
            title: fr ? "Réponses aux avis" : "Review replies",
            text: fr ? "Prépare une réponse à chaque nouvel avis, à approuver dans Avis." : "Drafts a reply to every new review, to approve in Reviews.",
          },
          {
            title: fr ? "Rapport mensuel et veille SEO" : "Monthly report and SEO watch",
            text: fr ? "Résumé du mois et liste de correctifs du site, écrits à partir de vos vrais chiffres." : "Month summary and website fix list, written from your real numbers.",
          },
        ];
  return (
    <div className="space-y-3 bg-white px-3 py-4">
      {items.map((item) => (
        <div key={item.title} className="rounded-xl border border-slate-200 p-4">
          <p className="text-sm font-semibold text-[#1d1d1f]">{item.title}</p>
          <p className="mt-1 text-sm text-slate-600">{item.text}</p>
        </div>
      ))}
      <Link
        href={AGENTS_HREF}
        className="inline-flex h-10 items-center justify-center rounded-lg bg-[#2a1728] px-4 text-sm font-semibold text-white hover:bg-[#3b2438]"
      >
        {kind === "autolists"
          ? fr ? "Régler Social Autopilot" : "Set up Social Autopilot"
          : fr ? "Gérer les agents IA" : "Manage AI agents"}
      </Link>
    </div>
  );
}

function EmptyPanel({ text }: { text: string }) {
  return (
    <p className="bg-white px-1 py-16 text-center text-sm text-slate-500">
      {text}
    </p>
  );
}
