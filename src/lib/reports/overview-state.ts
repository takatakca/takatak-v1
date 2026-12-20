import type {
  ReportDraftSummary,
  ReportMetricSummary,
  ReportOverviewData,
  ReportScheduleSummary,
  ReportTemplateSummary,
  SourceMeta,
} from "./types";

// One successful read cannot attest another section. Preserve its own source,
// and reserve null (rather than zero) for an unavailable KPI.
export function assembleReportsOverview(
  templates: SourceMeta & { templates: ReportTemplateSummary[] },
  drafts: SourceMeta & { drafts: ReportDraftSummary[] },
  metrics: SourceMeta & { metrics: ReportMetricSummary[] },
  schedules: SourceMeta & { schedules: ReportScheduleSummary[] },
): ReportOverviewData {
  const sectionSources = {
    templates: templates.source,
    drafts: drafts.source,
    metrics: metrics.source,
    schedules: schedules.source,
  };
  const sources = Object.values(sectionSources);
  const allDatabase = sources.every((source) => source === "database");
  const allMock = sources.every((source) => source === "mock");
  const allUnavailable = sources.every((source) => source === "unavailable");
  const count = (meta: SourceMeta, value: number) => meta.source === "unavailable" ? null : value;
  return {
    source: allDatabase ? "database" : allMock ? "mock" : "unavailable",
    sourceLabel: allDatabase
      ? "Données des rapports issues de la base. · Report data from the database."
      : allMock
        ? "Données de démonstration uniquement. · Demo data only."
        : allUnavailable
          ? drafts.sourceLabel
          : "Certaines sections ne disposent pas de données réelles vérifiées. · Some sections lack verified database data.",
    sectionSources,
    kpis: {
      reports: count(drafts, drafts.drafts.length),
      templates: count(templates, templates.templates.length),
      draftReports: count(drafts, drafts.drafts.filter((d) => d.status === "draft").length),
      readyReports: count(drafts, drafts.drafts.filter((d) => d.status === "ready").length),
      scheduledReports: count(schedules, schedules.schedules.length),
    },
    templates: templates.source === "unavailable" ? [] : templates.templates,
    drafts: drafts.source === "unavailable" ? [] : drafts.drafts,
    metrics: metrics.source === "unavailable" ? [] : metrics.metrics,
    schedules: schedules.source === "unavailable" ? [] : schedules.schedules,
  };
}
