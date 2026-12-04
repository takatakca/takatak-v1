import { LeadCard } from "@/components/leads/lead-card";
import { AccountText } from "@/components/dashboard/account-text";
import { LeadsEmptyState } from "@/components/leads/leads-empty-state";
import { LeadsHeader } from "@/components/leads/leads-header";
import { LeadsSourceBanner } from "@/components/leads/source-banner";
import { getLeadContactsData } from "@/lib/leads/leads-data";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function LeadInboxPage() {
  const say = await accountSay();
  const data = await getLeadContactsData();
  return (
    <div className="space-y-5">
      <LeadsHeader
        title={say("Lead Inbox")}
        subtitle={<AccountText text="Chaque demande et commande envoyée depuis votre site, avec le message complet et les fichiers joints. Rien n’est envoyé à un prospect sans la décision d’une personne. · Every request and order sent from your website, with the full message and attached files. Nothing is sent to a lead without a person deciding." />}
      />
      <LeadsSourceBanner source={data.source} label={data.sourceLabel} />
      {data.leads.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.leads.map((l) => <LeadCard key={l.id} lead={l} />)}
        </div>
      ) : (
        <LeadsEmptyState title={<AccountText text="Aucun prospect pour l’instant · No leads yet" />} description={<AccountText text="Vos prospects suivis apparaîtront ici. · Tracked leads appear here." />} />
      )}
    </div>
  );
}
