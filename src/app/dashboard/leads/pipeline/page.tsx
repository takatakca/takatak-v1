import { PipelineBoard } from "@/components/leads/pipeline-board";
import { LeadsHeader } from "@/components/leads/leads-header";
import { LeadsSourceBanner } from "@/components/leads/source-banner";
import { getLeadsPipelineData } from "@/lib/leads/leads-data";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function LeadsPipelinePage() {
  const say = await accountSay();
  const data = await getLeadsPipelineData();
  return (
    <div className="space-y-5">
      <LeadsHeader
        title={say("Pipeline")}
        subtitle={say("Vos prospects par étape, de la nouvelle demande jusqu’à gagné ou perdu. Ouvrez un prospect pour voir sa demande complète. · Your leads by stage, from new request to won or lost. Open a lead for the full request.")}
      />
      <LeadsSourceBanner source={data.source} label={data.sourceLabel} />
      <PipelineBoard leads={data.leads} />
    </div>
  );
}
