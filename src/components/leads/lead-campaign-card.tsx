import { AccountText } from "@/components/dashboard/account-text";
import { AccountWord } from "@/components/dashboard/account-word";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { LEAD_CAMPAIGN_STATUS_LABELS, leadToneForStatus } from "@/lib/leads/status";
import type { LeadCampaignSummary } from "@/lib/leads/types";

export function LeadCampaignCard({ campaign }: { campaign: LeadCampaignSummary }) {
  return (
    <Card>
      <CardBody className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{campaign.name}</h3>
            <p className="text-[11px] text-slate-400">{campaign.brandName ?? <AccountText text="Marque non attribuée · Unassigned brand" />}</p>
          </div>
          <Badge tone={leadToneForStatus(campaign.status)}><AccountWord text={LEAD_CAMPAIGN_STATUS_LABELS[campaign.status] ?? campaign.status} /></Badge>
        </div>
        {campaign.goal ? <p className="text-xs text-slate-600">{campaign.goal}</p> : null}
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
          {campaign.sourceName ? <span>Source : {campaign.sourceName}</span> : null}
          <span>· <AccountText text={`${campaign.leadCount} prospect(s) · ${campaign.leadCount} lead${campaign.leadCount === 1 ? "" : "s"}`} /></span>
          <span>· {campaign.budgetCents != null ? <AccountText text={`Budget ${(campaign.budgetCents / 100).toFixed(2).replace(".", ",")} ${campaign.currency} · Budget ${(campaign.budgetCents / 100).toFixed(2)} ${campaign.currency}`} /> : <AccountText text="Aucun budget noté · No budget recorded" />}</span>
          {campaign.startsAt ? <span>· {campaign.startsAt}{campaign.endsAt ? ` → ${campaign.endsAt}` : ""}</span> : null}
        </div>
      </CardBody>
    </Card>
  );
}
