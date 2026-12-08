import Link from "next/link";
import { ReportEmptyState } from "@/components/reports/report-empty-state";
import { ReportHeader } from "@/components/reports/report-header";
import { ReportSourceBanner } from "@/components/reports/source-banner";
import { ReportTemplateCard } from "@/components/reports/report-template-card";
import { getReportTemplatesData } from "@/lib/reports/reporting-data";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function ReportTemplatesPage() {
  const say = await accountSay();
  const data = await getReportTemplatesData();
  return (
    <div className="space-y-5">
      <ReportHeader
        title={say("Modèles de rapports · Report Templates")}
        subtitle={say("Les structures de rapports offertes à votre entreprise. Pour un nouveau modèle, écrivez à l’équipe. · The report structures available for your business. For a new template, ask the team.")}
      />
      <Link href="/dashboard/reports/builder" className="inline-flex min-h-11 items-center rounded-xl bg-[#1565D8] px-4 py-2 text-sm font-semibold text-white">
        {say("Créer un rapport mensuel maintenant → · Build a monthly report now →")}
      </Link>
      <ReportSourceBanner source={data.source} label={data.sourceLabel} />
      {data.templates.length ? (
        <div className="grid gap-3 lg:grid-cols-3 sm:grid-cols-2">
          {data.templates.map((t) => <ReportTemplateCard key={t.id} template={t} />)}
        </div>
      ) : (
        <ReportEmptyState title={say("Aucun modèle pour l’instant · No templates yet")} description={say("Les modèles de rapports s’affichent ici. · Report templates appear here.")} />
      )}
    </div>
  );
}
