import { AccountText } from "@/components/dashboard/account-text";
import { AccountWord } from "@/components/dashboard/account-word";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { SCHEDULE_FREQUENCY_LABELS, SCHEDULE_STATUS_LABELS, reportToneForStatus } from "@/lib/reports/status";
import type { ReportScheduleSummary } from "@/lib/reports/types";

export function ReportScheduleCard({ schedule }: { schedule: ReportScheduleSummary }) {
  return (
    <Card>
      <CardBody className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{schedule.name}</h3>
            <p className="text-[11px] text-slate-400">
              {schedule.clientName ?? "—"}{schedule.brandName ? ` · ${schedule.brandName}` : ""}
              {schedule.templateName ? <> · <AccountText text="Modèle · Template" /> : {schedule.templateName}</> : null}
            </p>
          </div>
          <Badge tone={reportToneForStatus(schedule.status)}><AccountWord text={SCHEDULE_STATUS_LABELS[schedule.status] ?? schedule.status} /></Badge>
        </div>
        <p className="text-xs text-slate-500">
          <AccountWord text={SCHEDULE_FREQUENCY_LABELS[schedule.frequency] ?? schedule.frequency} />
          {" · "}{schedule.nextRunAt ? <><AccountText text="Prochain rapport le · Next run" /> {schedule.nextRunAt}</> : <AccountText text="Aucun prochain rapport prévu · No next run set" />}
          {" · "}{schedule.lastRunAt ? <><AccountText text="Dernier rapport le · Last run" /> {schedule.lastRunAt}</> : <AccountText text="Jamais lancé · Never run" />}
        </p>
        {schedule.note ? <p className="text-[11px] text-slate-400">{schedule.note}</p> : null}
      </CardBody>
    </Card>
  );
}
