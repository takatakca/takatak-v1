import Link from "next/link";
import { CalendarClock } from "lucide-react";

import { ReportHeader } from "@/components/reports/report-header";
import { ReportScheduleCard } from "@/components/reports/report-schedule-card";
import { ReportSourceBanner } from "@/components/reports/source-banner";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { getPrisma } from "@/lib/db/prisma";
import { monthCoveredBy, MONTHLY_SCHEDULE_SOURCE } from "@/lib/reports/monthly-schedule";
import { getReportSchedulesData } from "@/lib/reports/reporting-data";
import { monthRange } from "@/lib/growth/report";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";

import { setMonthlySchedule } from "./actions";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

const TITLE = "Rapports planifiés · Scheduled reports";
const PURPOSE =
  "Votre rapport mensuel bâti automatiquement le 1er de chaque mois avec les vrais chiffres du mois écoulé, puis remis dans votre tableau de bord · Your monthly report built automatically on the 1st of each month from last month's real numbers, then delivered in your dashboard.";

const NOTICES: Record<string, { tone: "ok" | "warn"; text: string }> = {
  on: { tone: "ok", text: "Rapport mensuel automatique activé. · Automatic monthly report turned on." },
  off: { tone: "ok", text: "Rapport mensuel automatique en pause. · Automatic monthly report paused." },
  denied: { tone: "warn", text: "Votre rôle ne permet pas de changer ce réglage. · Your role cannot change this setting." },
  unavailable: { tone: "warn", text: "Réglage indisponible pour le moment ; réessayez. · Setting unavailable right now; try again." },
};

const day = (value: Date) => value.toLocaleDateString("fr-CA", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Toronto" });

export default async function ReportSchedulesPage({ searchParams }: { searchParams: Promise<{ saved?: string | string[] }> }) {
  const say = await accountSay();
  const params = await searchParams;
  const saved = Array.isArray(params.saved) ? params.saved[0] : params.saved;
  const access = await requireWorkspacePermission("view_reports", "/dashboard/reports/schedules");
  if ((await loadBrandRestriction(access)) !== null) {
    const data = await getReportSchedulesData(access);
    return (
      <div className="space-y-5">
        <ReportHeader title={say(TITLE)} subtitle={say("Calendrier des rapports de vos marques · Report schedule for your brands")} />
        <ReportSourceBanner source={data.source} label={data.sourceLabel} />
        {data.schedules.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {data.schedules.map((schedule) => <ReportScheduleCard key={schedule.id} schedule={schedule} />)}
          </div>
        ) : data.source === "database" ? <p className="text-sm text-slate-600">{say("Aucun rapport planifié pour vos marques. · No reports are scheduled for your brands.")}</p> : null}
      </div>
    );
  }
  const prisma = getPrisma();
  const clientId = access.activeClientId;
  // Only the authorized cron route runs due schedules. A failed read is not an off schedule.
  const read = prisma
    ? await prisma.reportSchedule
        .findFirst({
          where: { clientId, businessBrandId: null, metadata: { path: ["source"], equals: MONTHLY_SCHEDULE_SOURCE } },
          select: { status: true, nextRunAt: true, lastRunAt: true },
        })
        .then((schedule) => ({ available: true as const, schedule }))
        .catch(() => ({ available: false as const, schedule: null }))
    : { available: false as const, schedule: null };
  if (!read.available) {
    return (
      <div className="space-y-5">
        <ReportHeader title={say(TITLE)} subtitle={say(PURPOSE)} />
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {say("État du rapport automatique indisponible. Réessayez plus tard. · Automatic report status unavailable. Try again later.")}
        </p>
      </div>
    );
  }
  const schedule = read.schedule;
  const on = schedule?.status === "active_internal";
  const canChange = hasEffectivePermission(access, "create_content");
  const notice = saved ? NOTICES[saved] : undefined;

  return (
    <div className="space-y-5">
      <ReportHeader title={say(TITLE)} subtitle={say(PURPOSE)} badges={[{ label: "PDF" }, { label: say("Remise dans le tableau de bord · In-dashboard delivery") }]} />
      {notice ? (
        <p
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm ${notice.tone === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-950"}`}
        >
          {say(notice.text)}
        </p>
      ) : null}
      <Card>
        <CardHeader
          title={say("Rapport mensuel automatique · Automatic monthly report")}
          subtitle={say("Aucun courriel n’est envoyé : le rapport et son PDF arrivent dans Rapports, avec une notification · No email is sent: the report and its PDF arrive in Reports, with a notification.")}
          action={<Badge tone={on ? "success" : "neutral"}>{on ? say("Actif · On") : schedule ? say("En pause · Paused") : say("Pas activé · Off")}</Badge>}
        />
        <CardBody className="space-y-3">
          <p className="flex items-center gap-2 text-sm text-slate-700">
            <CalendarClock className="h-4 w-4 text-slate-400" />
            {on && schedule?.nextRunAt
              ? `Prochain rapport : ${day(schedule.nextRunAt)} (mois de ${monthRange(monthCoveredBy(schedule.nextRunAt)).label}) · Next report: ${schedule.nextRunAt.toISOString().slice(0, 10)}`
              : say("Activez-le pour recevoir votre rapport le 1er de chaque mois · Turn it on to get your report on the 1st of each month.")}
          </p>
          {schedule?.lastRunAt ? (
            <p className="text-xs text-slate-500">{say("Dernier rapport bâti : · Last built :")}{" "}{day(schedule.lastRunAt)}</p>
          ) : null}
          {canChange ? (
            <form action={setMonthlySchedule}>
              <input type="hidden" name="on" value={on ? "false" : "true"} />
              <button className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700">
                {on ? say("Mettre en pause · Pause") : say("Activer · Turn on")}
              </button>
            </form>
          ) : (
            <p className="text-xs text-slate-500">{say("Votre rôle permet de lire les rapports, pas de changer ce réglage · Your role can read reports, not change this setting.")}</p>
          )}
          <p className="text-xs text-slate-500">
            {say("Besoin d’un mois précis maintenant ? · Need a specific month now?")}{" "}<Link href="/dashboard/reports/builder" className="font-semibold text-emerald-700 hover:underline">{say("Rapports mensuels · Monthly reports")}</Link>
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
