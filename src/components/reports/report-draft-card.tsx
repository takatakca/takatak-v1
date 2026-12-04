import { AccountText } from "@/components/dashboard/account-text";
import { AccountWord } from "@/components/dashboard/account-word";
import { deliverReport } from "@/app/dashboard/reports/actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { REPORT_STATUS_LABELS, REPORT_TYPE_LABELS, reportToneForStatus } from "@/lib/reports/status";
import type { ReportDraftSummary } from "@/lib/reports/types";

export function ReportDraftCard({
  draft,
  canExport = false,
  canDeliver = false,
}: {
  draft: ReportDraftSummary;
  canExport?: boolean;
  canDeliver?: boolean;
}) {
  const exportable = canExport && draft.status !== "archived";
  return (
    <Card>
      <CardBody className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{draft.title}</h3>
            <p className="text-[11px] text-slate-400">
              <AccountWord text={REPORT_TYPE_LABELS[draft.type] ?? draft.type} /> · {draft.clientName ?? "—"}{draft.brandName ? ` · ${draft.brandName}` : ""}
            </p>
          </div>
          <Badge tone={reportToneForStatus(draft.status)}><AccountWord text={REPORT_STATUS_LABELS[draft.status] ?? draft.status} /></Badge>
        </div>
        {draft.summaryPreview ? <p className="text-xs leading-relaxed text-slate-600">{draft.summaryPreview}</p> : null}
        <p className="text-[11px] text-slate-400">
          {draft.periodStart && draft.periodEnd ? <><AccountText text="Période · Period" /> {draft.periodStart} → {draft.periodEnd} · </> : null}
          {draft.sectionCount} sections · {draft.metricCount} <AccountText text="indicateurs · metrics" />
        </p>
        {exportable ? (
          <div className="flex flex-wrap items-center gap-3">
            <a href={`/dashboard/reports/export/pdf?id=${draft.id}`} className="text-xs font-medium text-indigo-700 hover:text-indigo-500">
              <AccountText text="Télécharger le PDF · Download the PDF" />
            </a>
            {canDeliver ? (
              <form action={deliverReport}>
                <input type="hidden" name="reportId" value={draft.id} />
                <button type="submit" className="text-xs font-medium text-indigo-700 hover:text-indigo-500">
                  <AccountText text="Remettre dans le tableau de bord · Deliver in the dashboard" />
                </button>
              </form>
            ) : null}
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
