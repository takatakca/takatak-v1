import type { HourlySchedulerActivity } from "@/lib/ops/hourly-scheduler-activity";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";

type Props = { rows: HourlySchedulerActivity[] | null; fr: boolean };

export function HourlySchedulerActivityCard({ rows, fr }: Props) {
  const sourceLabels = {
    github_schedule: fr ? "GitHub planifié" : "GitHub schedule",
    host_schedule: fr ? "Hébergement planifié" : "Hosting schedule",
    manual: fr ? "Déclenchement manuel" : "Manual run",
  };
  const taskLabels = {
    "growth-reviews-sync": fr ? "Synchronisation des avis Google" : "Google review sync",
    "monthly-reports": fr ? "Rapports mensuels" : "Monthly reports",
  };
  const date = new Intl.DateTimeFormat(fr ? "fr-CA" : "en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Toronto",
  });
  return (
    <Card>
      <CardHeader title={fr ? "Passages horaires du planificateur" : "Hourly scheduler activity"} />
      <CardBody>
        {!rows?.length ? (
          <p className="text-sm text-slate-600">
            {rows
              ? (fr ? "Aucun passage enregistré dans les sept derniers jours." : "No runs recorded in the past seven days.")
              : (fr ? "L’historique du planificateur est indisponible." : "Scheduler history is unavailable.")}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[42rem] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th scope="col" className="px-3 py-2">{fr ? "Heure de Montréal" : "Montréal time"}</th>
                  <th scope="col" className="px-3 py-2">{fr ? "Opération" : "Operation"}</th>
                  <th scope="col" className="px-3 py-2">{fr ? "Résultat" : "Result"}</th>
                  <th scope="col" className="px-3 py-2">{fr ? "Déclenchement" : "Trigger"}</th>
                  <th scope="col" className="px-3 py-2">{fr ? "Révision et passage" : "Revision and run"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-3 py-2"><time dateTime={row.recordedAt.toISOString()}>{date.format(row.recordedAt)}</time></td>
                    <td className="px-3 py-2">{taskLabels[row.task]}</td>
                    <td className="space-y-1 px-3 py-2">
                      <Badge tone={row.status !== 200 || row.failed > 0 ? "danger" : "success"}>HTTP {row.status}</Badge>
                      <p className="text-xs text-slate-600">
                        {fr ? "Terminés" : "Completed"} {row.completed} · {fr ? "Échecs" : "Failures"} {row.failed}
                      </p>
                    </td>
                    <td className="px-3 py-2">{sourceLabels[row.source]}</td>
                    <td className="space-y-1 px-3 py-2">
                      <p className="font-mono text-xs" title={row.release ?? undefined}>{row.release?.slice(0, 7) ?? "—"}</p>
                      <p className="font-mono text-xs text-slate-500" title={row.runId}>{row.runId.slice(0, 8)}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
