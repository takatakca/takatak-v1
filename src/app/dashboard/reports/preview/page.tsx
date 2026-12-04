import { AccountWord } from "@/components/dashboard/account-word";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ReportBoundaryWarning } from "@/components/reports/report-boundary-warning";
import { ReportEmptyState } from "@/components/reports/report-empty-state";
import { ReportHeader } from "@/components/reports/report-header";
import { ReportMetricList } from "@/components/reports/report-metric-list";
import { ReportSectionPreview } from "@/components/reports/report-section-preview";
import { ReportSourceBanner } from "@/components/reports/source-banner";
import { REPORT_STATUS_LABELS, REPORT_TYPE_LABELS, reportToneForStatus } from "@/lib/reports/status";
import { getReportPreviewData } from "@/lib/reports/reporting-data";
import { accountSay, getAccountLanguage } from "@/lib/dashboard/account-language";
import { dashboardWord } from "@/lib/dashboard/words-fr";

export const dynamic = "force-dynamic";

export default async function ReportPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  const say = await accountSay();
  const lang = await getAccountLanguage();
  const params = await searchParams;
  const raw = Array.isArray(params.id) ? params.id[0] : params.id;
  const data = await getReportPreviewData(raw);
  return (
    <div className="space-y-5">
      <ReportHeader
        title={say("Aperçu du rapport · Report Preview")}
        subtitle={say("Aperçu interne du rapport. Le PDF et la remise restent dans cet espace. · Internal report preview. The PDF and delivery stay in this workspace.")}
        badges={[{ label: say("Aperçu interne · Internal preview"), status: "draft" }, { label: "PDF" }]}
      />
      <ReportSourceBanner source={data.source} label={data.sourceLabel} />
      {data.report ? (
        <Card>
          <CardHeader
            title={data.report.title}
            subtitle={`${dashboardWord(REPORT_TYPE_LABELS[data.report.type] ?? data.report.type, lang)} · ${data.report.clientName ?? "—"}${data.report.brandName ? " · " + data.report.brandName : ""}`}
            action={<Badge tone={reportToneForStatus(data.report.status)}><AccountWord text={REPORT_STATUS_LABELS[data.report.status] ?? data.report.status} /></Badge>}
          />
          <CardBody className="space-y-4">
            {data.report.summaryPreview ? (
              <p className="text-xs leading-relaxed text-slate-600">{data.report.summaryPreview}</p>
            ) : null}
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-900">{say("Sections")}</h3>
              <ReportSectionPreview sections={data.sections} />
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-900">{say("Indicateurs · Metrics")}</h3>
              <ReportMetricList metrics={data.metrics} />
            </div>
          </CardBody>
        </Card>
      ) : (
        <ReportEmptyState title={say("Aucun rapport à prévisualiser · No report to preview")} description={say("Créez d’abord un brouillon de rapport. · Create a report draft first.")} />
      )}
      <ReportBoundaryWarning />
    </div>
  );
}
