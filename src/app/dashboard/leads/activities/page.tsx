import { LeadActivityCard } from "@/components/leads/lead-activity-card";
import { LeadsEmptyState } from "@/components/leads/leads-empty-state";
import { LeadsHeader } from "@/components/leads/leads-header";
import { LeadsSourceBanner } from "@/components/leads/source-banner";
import { getLeadActivitiesData } from "@/lib/leads/leads-data";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function LeadActivitiesPage() {
  const say = await accountSay();
  const data = await getLeadActivitiesData();
  return (
    <div className="space-y-5">
      <LeadsHeader
        title={say("Activités · Activities")}
        subtitle={say("Suivis, notes et rappels de chaque prospect. Rien n’est envoyé à un prospect sans la décision d’une personne. · Follow-ups, notes and reminders for each lead. Nothing is sent to a lead without a person deciding.")}
      />
      <LeadsSourceBanner source={data.source} label={data.sourceLabel} />
      {data.activities.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.activities.map((a) => <LeadActivityCard key={a.id} activity={a} />)}
        </div>
      ) : (
        <LeadsEmptyState title={say("Aucune activité pour l’instant · No activities yet")} description={say("Les activités des prospects s’affichent ici. · Lead activities appear here.")} />
      )}
    </div>
  );
}
