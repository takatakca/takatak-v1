import { AccountText } from "@/components/dashboard/account-text";
import { reauditDueAction } from "@/app/dashboard/seo/actions";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { isDue, latestByUrl, MAX_REAUDIT_PER_RUN, type SeoScoreSnapshot } from "@/lib/seo/score-history";

export function SeoScoreHistory({
  rows,
  reauditCount,
}: {
  rows: SeoScoreSnapshot[];
  reauditCount: number | null;
}) {
  const now = new Date();
  const latest = latestByUrl(rows);
  const due = latest.filter((row) => isDue(row.auditedAt, now));

  return (
    <Card>
      <CardHeader
        title="Historique des scores"
        subtitle="Un ré-audit est dû 7 jours après le dernier contrôle de ce site. Le PDF ne porte pas la marque interne."
      />
      <CardBody className="space-y-4">
        {reauditCount !== null ? (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <AccountText text={`Ré-audits terminés : ${reauditCount}. Rien n’est publié à l’extérieur. · Re-audits done: ${reauditCount}. Nothing is published outside.`} />
          </p>
        ) : null}
        {rows.length === 0 ? (
          <p className="text-sm text-slate-600">
            <AccountText text="Aucun score enregistré pour cet espace. Lancez un audit : seul le résumé est conservé, pas le HTML. · No score saved for this workspace. Run an audit: only the summary is kept, not the HTML." />
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {rows.slice(0, 20).map((row) => {
              let host = row.url;
              try {
                host = new URL(row.url).host;
              } catch {
                host = row.url;
              }
              return (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{host}</p>
                    <p className="text-xs text-slate-500">{row.auditedAt.slice(0, 10)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-slate-900">{row.score}/100</span>
                    <a href={`/dashboard/seo/history/pdf?id=${row.id}`} className="text-xs font-medium text-indigo-700 hover:text-indigo-500">
                      PDF
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {due.length ? (
          <form action={reauditDueAction} className="space-y-2">
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {`Lancer les ré-audits dus (${Math.min(due.length, MAX_REAUDIT_PER_RUN)})`}
            </button>
            {due.length > MAX_REAUDIT_PER_RUN ? (
              <p className="text-xs text-slate-500"><AccountText text="Les autres sites restent dus pour le prochain passage. · The other sites stay due for the next run." /></p>
            ) : null}
          </form>
        ) : rows.length ? (
          <p className="text-xs text-slate-500"><AccountText text="Aucun site n’a encore 7 jours depuis son dernier score. · No site is 7 days past its last score yet." /></p>
        ) : null}
      </CardBody>
    </Card>
  );
}
