import Link from "next/link";
import { CalendarClock, FileBarChart2, FileCheck2, FileText, LayoutTemplate } from "lucide-react";
import { ReportBoundaryWarning } from "@/components/reports/report-boundary-warning";
import { ReportDraftCard } from "@/components/reports/report-draft-card";
import { ReportHeader } from "@/components/reports/report-header";
import { ReportKpiCard } from "@/components/reports/report-kpi-card";
import { ReportMetricList } from "@/components/reports/report-metric-list";
import { ReportScheduleCard } from "@/components/reports/report-schedule-card";
import { ReportSourceBanner } from "@/components/reports/source-banner";
import { ReportTemplateCard } from "@/components/reports/report-template-card";
import { getReportsOverviewData } from "@/lib/reports/reporting-data";
import { getServerAccessContext } from "@/lib/security/access-context";
import { hasEffectivePermission } from "@/lib/security/effective-permissions";
import { loadBrandRestriction } from "@/lib/security/member-brand-access";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function ReportsOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ delivery?: string | string[] }>;
}) {
  const say = await accountSay();
  const params = await searchParams;
  const raw = Array.isArray(params.delivery) ? params.delivery[0] : params.delivery;
  // Rendering reports is read-only; the authorized cron route handles due schedules.
  const { access } = await getServerAccessContext();
  const canReadReports = access.mode === "client_scoped" && hasEffectivePermission(access, "view_reports");
  const canWriteReports = canReadReports && hasEffectivePermission(access, "create_content");
  const canReadWorkspaceReports = canReadReports && (await loadBrandRestriction(access)) === null;
  const data = await getReportsOverviewData(access);
  const canExport = canReadReports && data.sectionSources.drafts === "database";
  const sectionHint = (source: "database" | "mock" | "unavailable") => source === "unavailable"
    ? say("Données indisponibles. Réessayez plus tard. · Data unavailable. Try again later.")
    : source === "mock" ? say("Données de démonstration. · Demo data.") : undefined;
  const kpis = [
    { label: say("Rapports · Reports"), value: data.kpis.reports, hint: sectionHint(data.sectionSources.drafts), icon: FileText },
    { label: say("Modèles · Templates"), value: data.kpis.templates, hint: sectionHint(data.sectionSources.templates), icon: LayoutTemplate },
    { label: say("Brouillons · Drafts"), value: data.kpis.draftReports, hint: sectionHint(data.sectionSources.drafts), icon: FileBarChart2 },
    { label: say("Prêts · Ready"), value: data.kpis.readyReports, hint: sectionHint(data.sectionSources.drafts), icon: FileCheck2 },
    { label: say("Planifiés · Scheduled"), value: data.kpis.scheduledReports, hint: sectionHint(data.sectionSources.schedules), icon: CalendarClock },
  ];
  return (
    <div className="space-y-6">
      <ReportHeader
        title={say("Rapports · Reports")}
        subtitle={say("Les rapports de cet espace : PDF privé et remise dans le tableau de bord · This workspace's reports: private PDF and in-dashboard delivery.")}
        badges={[{ label: "PDF" }, { label: say("Remise dans le tableau de bord · In-dashboard delivery") }]}
        actions={canReadWorkspaceReports && canWriteReports ? (
          <Link href="/dashboard/reports/builder" className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700">
            {say("Bâtir un rapport mensuel · Build a monthly report")}
          </Link>
        ) : undefined}
      />

      {raw === "sent" || raw === "already" ? (
        <p role="status" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800">
          {say("Consultez le statut du rapport pour confirmer sa remise dans le tableau de bord. · Check the report status to confirm in-dashboard delivery.")}
        </p>
      ) : null}
      {raw === "refused" || raw === "denied" || raw === "unavailable" ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {say("Ce rapport ne peut pas être remis depuis cet espace. · This report cannot be delivered from this workspace.")}
        </p>
      ) : null}

      <section aria-label={say("Indicateurs des rapports · Report KPIs")}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {kpis.map((k) => <ReportKpiCard key={k.label} label={k.label} value={k.value} icon={k.icon} hint={k.hint} />)}
        </div>
        <div className="mt-2"><ReportSourceBanner source={data.source} label={say(data.sourceLabel)} /></div>
      </section>

      <section className="space-y-3" aria-label={say("Templates")}>
        <h2 className="text-sm font-semibold text-slate-900">{say("Modèles · Templates")}</h2>
        {sectionHint(data.sectionSources.templates) ? <p className="text-sm text-slate-600">{sectionHint(data.sectionSources.templates)}</p> : null}
        <div className="grid gap-3 lg:grid-cols-3 sm:grid-cols-2">
          {data.templates.map((t) => <ReportTemplateCard key={t.id} template={t} />)}
        </div>
      </section>

      <section className="space-y-3" aria-label={say("Brouillons récents · Recent drafts")}>
        <h2 className="text-sm font-semibold text-slate-900">{say("Rapports récents · Recent reports")}</h2>
        {sectionHint(data.sectionSources.drafts) ? <p className="text-sm text-slate-600">{sectionHint(data.sectionSources.drafts)}</p> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          {data.drafts.map((d) => <ReportDraftCard key={d.id} draft={d} canExport={canExport} canDeliver={canWriteReports && canExport} />)}
        </div>
      </section>

      <section className="space-y-3" aria-label={say("Metrics snapshot")}>
        <h2 className="text-sm font-semibold text-slate-900">{say("Indicateurs · Metrics")}</h2>
        {sectionHint(data.sectionSources.metrics) ? <p className="text-sm text-slate-600">{sectionHint(data.sectionSources.metrics)}</p> : null}
        {data.sectionSources.metrics !== "unavailable" ? <ReportMetricList metrics={data.metrics} /> : null}
      </section>

      <section className="space-y-3" aria-label={say("Schedules")}>
        <h2 className="text-sm font-semibold text-slate-900">{say("Rapports planifiés · Scheduled reports")}</h2>
        {sectionHint(data.sectionSources.schedules) ? <p className="text-sm text-slate-600">{sectionHint(data.sectionSources.schedules)}</p> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          {data.schedules.map((s) => <ReportScheduleCard key={s.id} schedule={s} />)}
        </div>
      </section>

      <ReportBoundaryWarning />
    </div>
  );
}
