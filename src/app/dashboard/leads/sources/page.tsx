import Link from "next/link";
import { LeadSourceCard } from "@/components/leads/lead-source-card";
import { LeadsEmptyState } from "@/components/leads/leads-empty-state";
import { LeadsHeader } from "@/components/leads/leads-header";
import { LeadsSourceBanner } from "@/components/leads/source-banner";
import { getLeadSourcesData } from "@/lib/leads/leads-data";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function LeadSourcesPage() {
  const say = await accountSay();
  const data = await getLeadSourcesData();
  return (
    <div className="space-y-5">
      <LeadsHeader
        title={say("Sources")}
        subtitle={say("D’où viennent vos prospects : formulaires du site, commandes, campagnes et sources ajoutées par votre équipe. · Where your leads come from: website forms, orders, campaigns and the sources your team adds.")}
      />
      <Link href="/dashboard/leads/inbox" className="inline-flex min-h-11 items-center rounded-xl bg-[#1565D8] px-4 py-2 text-sm font-semibold text-white">
        {say("Ouvrir la boîte de prospects et les traiter → · Open the lead inbox and work them →")}
      </Link>
      <LeadsSourceBanner source={data.source} label={data.sourceLabel} />
      {data.sources.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.sources.map((s) => <LeadSourceCard key={s.id} source={s} />)}
        </div>
      ) : (
        <LeadsEmptyState title={say("Aucune source pour l’instant · No sources yet")} description={say("Les sources des prospects s’affichent ici. · Lead sources appear here.")} />
      )}
    </div>
  );
}
