import { LeadCampaignCard } from "@/components/leads/lead-campaign-card";
import { AccountText } from "@/components/dashboard/account-text";
import { LeadsEmptyState } from "@/components/leads/leads-empty-state";
import { LeadsHeader } from "@/components/leads/leads-header";
import { LeadsSourceBanner } from "@/components/leads/source-banner";
import { getLeadCampaignsData } from "@/lib/leads/leads-data";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function LeadCampaignsPage() {
  const say = await accountSay();
  const data = await getLeadCampaignsData();
  return (
    <div className="space-y-5">
      <LeadsHeader
        title={say("Lead Campaigns")}
        subtitle={<AccountText text="Les campagnes qui vous amènent des prospects, avec leur objectif, leurs dates et leurs résultats. · The campaigns that bring you leads, with their goal, dates and results." />}
      />
      <LeadsSourceBanner source={data.source} label={data.sourceLabel} />
      {data.campaigns.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.campaigns.map((c) => <LeadCampaignCard key={c.id} campaign={c} />)}
        </div>
      ) : (
        <LeadsEmptyState title={<AccountText text="Aucune campagne pour l’instant · No campaigns yet" />} description={<AccountText text="Vos campagnes de prospects apparaîtront ici. · Lead campaigns appear here." />} />
      )}
    </div>
  );
}
