import { Activity, Inbox, Megaphone, Target, Users } from "lucide-react";
import { AccountText } from "@/components/dashboard/account-text";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { QuickLinks } from "@/components/dashboard/quick-links";
import { LeadActivityCard } from "@/components/leads/lead-activity-card";
import { LeadCampaignCard } from "@/components/leads/lead-campaign-card";
import { LeadCard } from "@/components/leads/lead-card";
import { LeadsHeader } from "@/components/leads/leads-header";
import { LeadsKpiCard } from "@/components/leads/leads-kpi-card";
import { LeadsSourceBanner } from "@/components/leads/source-banner";
import { leadStatusPair, leadToneForStatus } from "@/lib/leads/status";
import { getLeadsOverviewData } from "@/lib/leads/leads-data";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

const QUICK_ACTIONS = [
  { label: "Boîte de réception · Inbox", href: "/dashboard/leads/inbox" },
  { label: "Pipeline", href: "/dashboard/leads/pipeline" },
  { label: "Contacts", href: "/dashboard/leads/contacts" },
  { label: "Sources", href: "/dashboard/leads/sources" },
  { label: "Campagnes · Campaigns", href: "/dashboard/leads/campaigns" },
  { label: "Activités · Activities", href: "/dashboard/leads/activities" },
  { label: "Demander à l’équipe · Ask the team", href: "/dashboard/support" },
  { label: "Confidentialité R2F · R2F privacy requests", href: "/dashboard/r2f-privacy" },
];

export default async function LeadsOverviewPage() {
  const say = await accountSay();
  const data = await getLeadsOverviewData();
  const kpis = [
    { label: say("Prospects · Leads"), value: data.kpis.leads, icon: Users },
    { label: say("Sources"), value: data.kpis.sources, icon: Inbox },
    { label: say("Campagnes · Campaigns"), value: data.kpis.campaigns, icon: Megaphone },
    { label: say("Suivis prévus · Follow-ups"), value: data.kpis.followUpsPlanned, icon: Activity },
    { label: say("Qualifiés · Qualified"), value: data.kpis.qualifiedLeads, icon: Target },
  ];
  return (
    <div className="space-y-6">
      <LeadsHeader
        title={say("Prospects · Leads")}
        subtitle={<AccountText text="Toutes les demandes de votre site et de vos campagnes au même endroit : réception, pipeline et suivis · Every request from your website and campaigns in one place." />}
      />

      <section aria-label={say("Leads KPIs")}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {kpis.map((k) => <LeadsKpiCard key={k.label} label={k.label} value={k.value} icon={k.icon} />)}
        </div>
        <div className="mt-2"><LeadsSourceBanner source={data.source} label={data.sourceLabel} /></div>
      </section>

      <Card>
        <CardHeader title={say("Pipeline")} subtitle={<AccountText text="Combien de prospects à chaque étape · How many leads at each stage." />} />
        <CardBody className="flex flex-wrap gap-2">
          {data.pipelineCounts.map((p) => (
            <span key={p.status} className="flex items-center gap-1.5 text-xs text-slate-600">
              <Badge tone={leadToneForStatus(p.status)}>{say(leadStatusPair(p.status))}</Badge> ×{p.count}
            </span>
          ))}
        </CardBody>
      </Card>

      <section className="space-y-3" aria-label={say("Recent leads")}>
        <h2 className="text-sm font-semibold text-slate-900">{say("Boîte de réception · Inbox")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {data.leads.slice(0, 4).map((l) => <LeadCard key={l.id} lead={l} />)}
        </div>
      </section>

      <section className="space-y-3" aria-label={say("Campaigns")}>
        <h2 className="text-sm font-semibold text-slate-900">{say("Campagnes · Campaigns")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {data.campaigns.map((c) => <LeadCampaignCard key={c.id} campaign={c} />)}
        </div>
      </section>

      <section className="space-y-3" aria-label={say("Activities")}>
        <h2 className="text-sm font-semibold text-slate-900">{say("Activités récentes · Recent activities")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {data.activities.slice(0, 4).map((a) => <LeadActivityCard key={a.id} activity={a} />)}
        </div>
      </section>

      <QuickLinks links={QUICK_ACTIONS} />
    </div>
  );
}
